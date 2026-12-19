package com.localite.backend.service;
import com.google.firebase.messaging.*;
import com.localite.backend.model.PushDelivery;
import com.localite.backend.repository.PushDeliveryRepository;
import java.time.Instant;
import java.util.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;

@Component
public class PushDeliveryWorker {
    private final PushDeliveryRepository jobs;
    private final com.localite.backend.repository.DeviceInstallationRepository devices;
    private final TransactionTemplate transaction;
    public PushDeliveryWorker(PushDeliveryRepository jobs,PlatformTransactionManager manager,com.localite.backend.repository.DeviceInstallationRepository devices){this.jobs=jobs;this.devices=devices;this.transaction=new TransactionTemplate(manager);}
    private record Dispatch(Long id,String token,Long notificationId,String title,String body,String route,Long targetId){}
    @Scheduled(fixedDelay=5000,initialDelay=15000)
    public void deliver() {
        List<Dispatch> batch=transaction.execute(status->{
            List<Dispatch> result=new ArrayList<>();
            for(PushDelivery job:jobs.ready(Instant.now(),org.springframework.data.domain.PageRequest.of(0,20))){
                var owner=job.getDevice().getUser();String kind=job.getNotification().getType();
                boolean enabled="CHAT".equals(kind)?owner.isPushMessages():"LOCATION".equals(kind)?owner.isPushLocation():"SAFETY".equals(kind)?owner.isSafetyAlerts():owner.isPushInvitations();
                if(!enabled || !job.getDevice().getUser().getId().equals(job.getNotification().getUser().getId())
                    || job.getDevice().getUser().isBanned()
                    || job.getDevice().getUpdatedAt().isBefore(Instant.now().minusSeconds(30L*86400))){
                    job.setStatus("CANCELLED");continue;
                }
                job.setStatus("SENDING");job.setNextAttempt(Instant.now().plusSeconds(300));job.setAttempts(job.getAttempts()+1);
                String title="SAFETY".equals(kind)?"Localite Safety Alert":"CHAT".equals(kind)?"New Message":"Localite";
                String message=job.getNotification().getMessage();
                String body=(message==null || message.isBlank())?"You have a new update.":message;
                result.add(new Dispatch(job.getId(),job.getDevice().getToken(),job.getNotification().getId(),title,body,job.getRoute(),job.getTargetId()));
            }
            return result;
        });
        if(batch==null)return;
        for(Dispatch job:batch){
            String result="DELIVERED";
            try{
                var builder=com.google.firebase.messaging.Message.builder().setToken(job.token())
                    .setNotification(com.google.firebase.messaging.Notification.builder().setTitle(job.title()).setBody(job.body()).build())
                    .setAndroidConfig(AndroidConfig.builder().setPriority(AndroidConfig.Priority.HIGH)
                        .setNotification(AndroidNotification.builder().setChannelId("localite-updates").setTag("localite-"+job.notificationId()).build()).build())
                    .putData("notificationId",job.notificationId().toString());
                if(job.route()!=null)builder.putData("route",job.route());
                if(job.targetId()!=null)builder.putData("targetId",job.targetId().toString());
                FirebaseMessaging.getInstance().send(builder.build());
            }catch(FirebaseMessagingException error){
                result=error.getMessagingErrorCode()==MessagingErrorCode.UNREGISTERED?"INVALID":"RETRY";
            }catch(Exception error){result="RETRY";}
            String outcome=result;
            transaction.executeWithoutResult(status->jobs.findById(job.id()).ifPresent(entity->{
                if("INVALID".equals(outcome)){Long id=entity.getDevice().getId();jobs.deleteByDeviceId(id);devices.deleteById(id);return;}
                entity.setStatus("RETRY".equals(outcome)?entity.getAttempts()>=8?"FAILED":"PENDING":outcome);
                entity.setNextAttempt(Instant.now().plusSeconds(Math.min(3600,30L*(1L<<Math.min(7,entity.getAttempts())))));
            }));
        }
    }
}
