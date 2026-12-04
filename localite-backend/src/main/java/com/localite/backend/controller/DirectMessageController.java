package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.DirectMessageRepository;
import com.localite.backend.service.*;
import java.security.Principal;
import java.util.*;
import org.springframework.messaging.handler.annotation.*;
import com.localite.backend.service.RealtimeEmitter;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/messages/direct")
public class DirectMessageController {
    private final DirectMessageRepository messages;
    private final AccessService access;
    private final RealtimeEmitter live;
    private final NotificationService notifications;
    private final AttachmentService attachments;
    public DirectMessageController(DirectMessageRepository messages,AccessService access,RealtimeEmitter live,NotificationService notifications,AttachmentService attachments) {
        this.messages=messages;this.access=access;this.live=live;this.notifications=notifications;this.attachments=attachments;
    }
    @GetMapping("/conversations")
    public List<DirectMessage> conversations(Principal principal) {
        User user=access.actor(principal); Map<Long,DirectMessage> latest=new LinkedHashMap<>();
        for(DirectMessage message:messages.findBySenderIdOrReceiverIdOrderBySentAtDesc(user.getId(),user.getId())) {
            Long other=message.getSender().getId().equals(user.getId())?message.getReceiver().getId():message.getSender().getId();
            if(!access.blocked(user.getId(),other)) latest.putIfAbsent(other,message);
            if(latest.size()>=100) break;
        }
        return List.copyOf(latest.values());
    }
    @GetMapping("/{otherUserId}")
    public List<DirectMessage> history(@PathVariable Long otherUserId,@RequestParam(required=false) Long before,Principal principal) {
        User user=access.actor(principal);access.recipient(otherUserId,principal);
        List<DirectMessage> page=messages.findPage(user.getId(),otherUserId,before,org.springframework.data.domain.PageRequest.of(0,50));
        return page.stream().sorted(Comparator.comparing(DirectMessage::getId)).toList();
    }
    public record MessageInput(String content,String messageType,String metadata) {}
    @PostMapping("/{otherUserId}")
    @Transactional
    public DirectMessage send(@PathVariable Long otherUserId,@RequestBody MessageInput input,Principal principal) {
        User sender=access.actor(principal);User receiver=access.recipient(otherUserId,principal);
        if(sender.getId().equals(receiver.getId())) throw new IllegalArgumentException("Choose another member.");
        String type=input.messageType()==null?"TEXT":input.messageType();
        if(!List.of("TEXT","IMAGE","VOICE","LOCATION").contains(type)) throw new IllegalArgumentException("Unsupported message type.");
        if(input.content()==null || input.content().isBlank() || input.content().length()>4000)
            throw new IllegalArgumentException("Messages must contain 1?4000 characters.");
        if(!"TEXT".equals(type) && (input.metadata()==null || input.metadata().length()>2048))
            throw new IllegalArgumentException("This attachment is invalid.");
        attachments.validate(type,input.metadata(),sender.getId(),receiver.getId(),null);
        DirectMessage message=new DirectMessage(sender,receiver,input.content().trim());
        message.setMessageType(type);message.setMetadata(input.metadata());messages.save(message);
        live.convertAndSendToUser(receiver.getFirebaseUid(),"/queue/messages",message);
        live.convertAndSendToUser(sender.getFirebaseUid(),"/queue/messages",message);
        notifications.create(receiver,"You have a new message.","LOCATION".equals(type)?"LOCATION":"CHAT","DirectMessage",sender.getId());
        return message;
    }
    @MessageMapping("/user/{otherUserId}/sendMessage")
    @Transactional
    public void sendLive(@DestinationVariable Long otherUserId,@Payload MessageInput input,Principal principal) {
        send(otherUserId,input,principal);
    }
}
