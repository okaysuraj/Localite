package com.localite.backend.controller;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events")
public class LiveEventController {
    private final AccessService access;private final SimpMessagingTemplate live;
    private final Map<Long,Map<Long,Position>> positions=new ConcurrentHashMap<>();
    public LiveEventController(AccessService access,SimpMessagingTemplate live){this.access=access;this.live=live;}
    public record Input(Double latitude,Double longitude){}
    public record Position(Long userId,String username,Double latitude,Double longitude,Instant updatedAt){}
    private void expire(){
        positions.values().forEach(map->map.values().removeIf(p->p.updatedAt().isBefore(Instant.now().minusSeconds(120))));
        positions.entrySet().removeIf(entry->entry.getValue().isEmpty());
    }
    @GetMapping("/{eventId}/locations")
    public Collection<Position> list(@PathVariable Long eventId,Principal principal){
        access.participant(eventId,principal);expire();return List.copyOf(positions.getOrDefault(eventId,Map.of()).values());
    }
    @PostMapping("/{eventId}/location")
    public Position update(@PathVariable Long eventId,@RequestBody Input input,Principal principal){
        access.participant(eventId,principal);var actor=access.actor(principal);expire();
        if(input.latitude()==null || input.longitude()==null || !Double.isFinite(input.latitude()) || !Double.isFinite(input.longitude())
            || Math.abs(input.latitude())>90 || Math.abs(input.longitude())>180)throw new IllegalArgumentException("Invalid coordinates.");
        if(positions.size()>1000 && !positions.containsKey(eventId))throw new IllegalArgumentException("Location service is busy. Try again.");
        var members=positions.computeIfAbsent(eventId,id->new ConcurrentHashMap<>());
        if(members.size()>=100 && !members.containsKey(actor.getId()))throw new IllegalArgumentException("Location sharing is full for this event.");
        Position position=new Position(actor.getId(),actor.getUsername(),input.latitude(),input.longitude(),Instant.now());
        members.put(actor.getId(),position);live.convertAndSend("/topic/event/"+eventId+"/location",position);return position;
    }
    @DeleteMapping("/{eventId}/location")
    public Map<String,Object> stop(@PathVariable Long eventId,Principal principal){
        access.participant(eventId,principal);
        var actor=access.actor(principal);var members=positions.get(eventId);if(members!=null)members.remove(actor.getId());
        live.convertAndSend("/topic/event/"+eventId+"/location",(Object)Map.of("userId",actor.getId(),"stopped",true));
        return Map.of("sharing",false);
    }
    @MessageMapping("/event/{eventId}/location")
    public void updateLive(@DestinationVariable Long eventId,@Payload Input input,Principal principal){update(eventId,input,principal);}
}
