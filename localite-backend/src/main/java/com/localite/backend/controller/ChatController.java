package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.MessageRepository;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.util.*;
import org.springframework.messaging.handler.annotation.*;
import com.localite.backend.service.RealtimeEmitter;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/events")
public class ChatController {
    private final MessageRepository messages;
    private final AccessService access;
    private final com.localite.backend.repository.RsvpRepository rsvps;
    private final com.localite.backend.service.NotificationService notifications;
    private final com.localite.backend.service.AttachmentService attachments;
    private final RealtimeEmitter live;
    public ChatController(MessageRepository messages,AccessService access,RealtimeEmitter live,com.localite.backend.service.AttachmentService attachments, com.localite.backend.repository.RsvpRepository rsvps, com.localite.backend.service.NotificationService notifications) {
        this.messages=messages; this.access=access; this.live=live;this.attachments=attachments;this.rsvps=rsvps;this.notifications=notifications;
    }
    private Map<String,Object> view(Message msg) {
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("id", msg.getId());
        result.put("content", msg.getContent() == null ? "" : msg.getContent());
        result.put("sentAt", msg.getSentAt());
        result.put("sender", msg.getSender().getUsername());
        result.put("senderId", msg.getSender().getId());
        result.put("messageType", msg.getMessageType() == null ? "TEXT" : msg.getMessageType());
        result.put("metadata", msg.getMetadata() == null ? "" : msg.getMetadata());
        return result;
    }
    @GetMapping("/{eventId}/messages")
    public List<Map<String,Object>> history(@PathVariable Long eventId,
        @RequestParam(required=false) Long before, Principal principal) {
        access.participant(eventId,principal);
        List<Message> page=messages.findPage(eventId,before,org.springframework.data.domain.PageRequest.of(0,50));
        return page.stream().sorted(Comparator.comparing(Message::getId)).map(this::view).toList();
    }
    @PostMapping("/{eventId}/messages")
    @Transactional
    public Map<String,Object> send(@PathVariable Long eventId,@RequestBody Map<String,String> payload,Principal principal) {
        Event event=access.participant(eventId,principal); String content=payload.get("content");
        if(content==null || content.isBlank() || content.length()>4000) throw new IllegalArgumentException("Messages must contain 1-4000 characters.");
        String type=payload.getOrDefault("messageType","TEXT");
        if(!List.of("TEXT","IMAGE","VOICE","LOCATION").contains(type))throw new IllegalArgumentException("Unsupported message type.");
        attachments.validate(type,payload.get("metadata"),access.actor(principal).getId(),null,eventId);
        Message draft=new Message(event,access.actor(principal),content.trim());
        draft.setMessageType(type);draft.setMetadata(payload.get("metadata"));
        Message msg=messages.save(draft);
        Map<String,Object> response=view(msg);
        live.convertAndSend("/topic/events/"+eventId,(Object)response);
        java.util.Map<Long,User> recipients=new java.util.LinkedHashMap<>();
        recipients.put(event.getHost().getId(),event.getHost());
        rsvps.findByEventId(eventId).stream().filter(r->r.getStatus()==RsvpStatus.GOING||r.getStatus()==RsvpStatus.ATTENDED).limit(100)
            .forEach(r->recipients.put(r.getUser().getId(),r.getUser()));
        User sender=access.actor(principal);
        for(User recipient:recipients.values())if(!recipient.getId().equals(sender.getId()) && !recipient.isBanned() && !access.blocked(sender.getId(),recipient.getId()))
            notifications.create(recipient,"New message in an event chat.","LOCATION".equals(type)?"LOCATION":"CHAT","EventDetail",eventId);
        return response;
    }
    @MessageMapping("/events/{eventId}/sendMessage")
    @Transactional
    public void sendLive(@DestinationVariable Long eventId,@Payload Map<String,String> payload,Principal principal) {
        send(eventId,payload,principal);
    }
}
