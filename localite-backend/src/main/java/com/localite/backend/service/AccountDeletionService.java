package com.localite.backend.service;
import com.google.firebase.auth.*;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import java.nio.file.*;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.beans.factory.annotation.Value;

@Service
public class AccountDeletionService {
    private final AccessService access;private final UserRepository users;
    private final AccountDeletionRepository requests;private final DeviceInstallationRepository devices;
    private final PushDeliveryRepository pushes;private final jakarta.persistence.EntityManager em;
    private final TransactionTemplate tx;private final Path mediaDirectory;
    public AccountDeletionService(AccessService access,UserRepository users,AccountDeletionRepository requests,
        DeviceInstallationRepository devices,PushDeliveryRepository pushes,jakarta.persistence.EntityManager em,
        PlatformTransactionManager manager,@Value("${localite.media.directory:.localite-media}")String mediaDirectory){
        this.access=access;this.users=users;this.requests=requests;this.devices=devices;this.pushes=pushes;this.em=em;
        this.tx=new TransactionTemplate(manager);this.mediaDirectory=Path.of(mediaDirectory).toAbsolutePath().normalize();
    }
    @Transactional
    public void request(Authentication authentication){
        User user=access.actor(authentication);
        if(!(authentication.getDetails() instanceof FirebaseToken token)
            || !(token.getClaims().get("auth_time") instanceof Number issued)
            || Instant.now().getEpochSecond()-issued.longValue()>300)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Confirm your identity again before deleting your account.");
        AccountDeletion request=new AccountDeletion();request.setFirebaseUid(user.getFirebaseUid());
        var profileMedia=em.createQuery("select m.id from StoredMedia m where m.owner.id=:id and m.purpose='profile'",String.class).setParameter("id",user.getId()).getResultList();
        request.setProfileMedia(String.join(",",profileMedia));requests.save(request);
        for(DeviceInstallation device:devices.findByUserId(user.getId())){pushes.deleteByDeviceId(device.getId());devices.delete(device);}
        // Preserve shared event and message ownership, while removing the account's personal details.
        user.setBanned(true);user.setUsername("Deleted account");user.setEmail(null);
        // Keep the UID on the banned tombstone so a still-valid token cannot provision a replacement account while deletion is queued.
        user.setProfilePhotoUrl(null);user.setBio(null);user.setNeighborhood(null);user.setPhoneNumber(null);
        user.setInstagramHandle(null);user.setTwitterHandle(null);user.setLinkedinHandle(null);
        user.setInterests(null);user.setSportsInterests(null);user.setAge(null);user.setGender(null);user.setLookingFor(null);user.setAvailability(null);
        user.setPublicProfile(false);user.setPreciseLocation(false);user.setLiveActivity(false);users.save(user);
        em.createQuery("delete from Follow f where f.follower.id=:id or f.following.id=:id").setParameter("id",user.getId()).executeUpdate();
        em.createQuery("delete from Connection c where c.requester.id=:id or c.receiver.id=:id").setParameter("id",user.getId()).executeUpdate();
    }
    private record Work(Long id,String uid,String profileMedia){}
    @Scheduled(fixedDelay=30000,initialDelay=30000)
    public void removeIdentity(){
        List<Work> batch=tx.execute(status->{
            List<Work> work=new ArrayList<>();
            for(AccountDeletion request:requests.ready(Instant.now(),org.springframework.data.domain.PageRequest.of(0,10))){
                request.setStatus("PROCESSING");request.setNextAttempt(Instant.now().plusSeconds(300));request.setAttempts(request.getAttempts()+1);
                work.add(new Work(request.getId(),request.getFirebaseUid(),request.getProfileMedia()));
            }return work;
        });
        if(batch==null)return;
        for(Work work:batch){
            boolean removed=false;
            try{FirebaseAuth.getInstance().deleteUser(work.uid());removed=true;}
            catch(FirebaseAuthException error){removed=error.getAuthErrorCode()==AuthErrorCode.USER_NOT_FOUND;}
            catch(Exception error){/* The durable request is retried without restoring access. */}
            if(removed && work.profileMedia()!=null && !work.profileMedia().isBlank()){
                try{for(String id:work.profileMedia().split(",")){
                    var file=mediaDirectory.resolve(id).normalize();
                    if(!id.matches("[a-f0-9-]{36}")||!file.getParent().equals(mediaDirectory))throw new java.io.IOException("Invalid stored media identifier.");
                    Files.deleteIfExists(file);
                }}catch(java.io.IOException error){removed=false;}
            }
            boolean done=removed;
            tx.executeWithoutResult(status->requests.findById(work.id()).ifPresent(request->{
                if(done){
                    if(work.profileMedia()!=null && !work.profileMedia().isBlank())em.createQuery("delete from StoredMedia m where m.id in :ids").setParameter("ids",List.of(work.profileMedia().split(","))).executeUpdate();
                    requests.delete(request);
                }
                else {request.setStatus("PENDING");request.setNextAttempt(Instant.now().plusSeconds(300));}
            }));
        }
    }
}
