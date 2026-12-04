package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/safety")
public class SafetyController {
    private final AccessService access;private final EmergencyAlertRepository alerts;private final SafetyContactRepository contacts;private final com.localite.backend.service.NotificationService notifications;
    public SafetyController(AccessService access,EmergencyAlertRepository alerts,SafetyContactRepository contacts,com.localite.backend.service.NotificationService notifications){this.access=access;this.alerts=alerts;this.contacts=contacts;this.notifications=notifications;}
    public record AlertInput(Double lat,Double lng){}
    @PostMapping("/panic") @Transactional
    public Map<String,Object> record(@RequestBody AlertInput input,Principal principal){
        User actor=access.actor(principal);
        if((input.lat()==null)!=(input.lng()==null) || (input.lat()!=null && (!Double.isFinite(input.lat()) || Math.abs(input.lat())>90))
            || (input.lng()!=null && (!Double.isFinite(input.lng()) || Math.abs(input.lng())>180)))throw new IllegalArgumentException("Invalid location.");
        EmergencyAlert alert=new EmergencyAlert(actor,input.lat(),input.lng());alert.setStatus("RECORDED");alerts.save(alert);
        int queued=0;
        for(SafetyContact contact:contacts.findByOwnerId(actor.getId())){
            User member=contact.getMember();
            if(!member.isBanned() && !access.blocked(actor.getId(),member.getId())){
                notifications.create(member,"A trusted connection shared a safety alert.","SAFETY","SafetyCenter",alert.getId());queued++;
            }
        }
        return Map.of("alertId",alert.getId(),"status","RECORDED","notifiedContacts",queued,"message","Alert saved. Notifications queued for "+queued+" trusted contacts. Localite has not called emergency services.");
    }
    @GetMapping("/alerts")
    public List<EmergencyAlert> history(Principal principal){
        User actor=access.actor(principal);
        return alerts.findAllByOrderByCreatedAtDesc().stream().filter(a->actor.isAdmin()||a.getUser().getId().equals(actor.getId())||(contacts.existsByOwnerIdAndMemberId(a.getUser().getId(),actor.getId())&&!access.blocked(a.getUser().getId(),actor.getId()))).limit(100).toList();
    }
}
