package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.dto.ProfileView;
import com.localite.backend.repository.*;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
@RestController @RequestMapping("/api/safety/contacts")
public class SafetyContactController {
    private final SafetyContactRepository contacts;private final ConnectionRepository connections;private final AccessService access;
    public SafetyContactController(SafetyContactRepository contacts,ConnectionRepository connections,AccessService access){
        this.contacts=contacts;this.connections=connections;this.access=access;
    }
    @GetMapping public List<Map<String,Object>> list(Principal principal){
        return contacts.findByOwnerId(access.actor(principal).getId()).stream()
            .filter(c->!c.getMember().isBanned()).map(c->ProfileView.publicProfile(c.getMember())).toList();
    }
    @PostMapping("/{memberId}") @Transactional
    public Map<String,Object> add(@PathVariable Long memberId,Principal principal){
        User actor=access.actor(principal);User member=access.recipient(memberId,principal);
        if(actor.getId().equals(memberId))throw new IllegalArgumentException("Choose another member.");
        boolean accepted=connections.findByRequesterIdAndReceiverId(actor.getId(),memberId).filter(c->c.getStatus()==ConnectionStatus.ACCEPTED).isPresent()
            || connections.findByRequesterIdAndReceiverId(memberId,actor.getId()).filter(c->c.getStatus()==ConnectionStatus.ACCEPTED).isPresent();
        if(!accepted)throw new IllegalArgumentException("Only accepted connections can be safety contacts.");
        if(contacts.existsByOwnerIdAndMemberId(actor.getId(),memberId))return Map.of("saved",true);
        if(contacts.findByOwnerId(actor.getId()).size()>=5)throw new IllegalArgumentException("You can choose up to five safety contacts.");
        SafetyContact contact=new SafetyContact();contact.setOwner(actor);contact.setMember(member);contacts.save(contact);return Map.of("saved",true);
    }
    @DeleteMapping("/{memberId}") @Transactional
    public Map<String,Object> remove(@PathVariable Long memberId,Principal principal){
        contacts.findByOwnerIdAndMemberId(access.actor(principal).getId(),memberId).ifPresent(contacts::delete);return Map.of("removed",true);
    }
}
