package com.localite.backend.service;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.RealtimeEmitter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {
    private final NotificationRepository notifications;
    private final DeviceInstallationRepository devices;
    private final PushDeliveryRepository deliveries;
    private final RealtimeEmitter live;
    public NotificationService(NotificationRepository notifications,DeviceInstallationRepository devices,
        PushDeliveryRepository deliveries,RealtimeEmitter live) {
        this.notifications=notifications;this.devices=devices;this.deliveries=deliveries;this.live=live;
    }
    @Transactional
    public Notification create(User user,String message,String type,String route,Long targetId) {
        Notification draft=new Notification(user,message,type);draft.setRoute(route);draft.setTargetId(targetId);
        Notification notification=notifications.save(draft);
        boolean enabled="LOCATION".equals(type)?user.isPushLocation():"CHAT".equals(type)?user.isPushMessages():"SAFETY".equals(type)?user.isSafetyAlerts():user.isPushInvitations();
        if(enabled) for(DeviceInstallation device:devices.findByUserId(user.getId())) {
            PushDelivery job=new PushDelivery();job.setDevice(device);job.setNotification(notification);
            job.setRoute(route);job.setTargetId(targetId);deliveries.save(job);
        }
        live.convertAndSendToUser(user.getFirebaseUid(),"/queue/notifications",
            java.util.Map.of("id",notification.getId(),"message",message,"type",type));
        return notification;
    }
}
