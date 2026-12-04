package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.AccessService;
import java.io.*;
import java.nio.file.*;
import java.security.Principal;
import java.util.*;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/media")
public class UploadController {
    private final Path directory;
    private final AccessService access;
    private final StoredMediaRepository media;
    private final UserRepository users;
    private final EventMediaRepository memories;
    private final RsvpRepository rsvps;
    private final EventRepository events;
    private final EventInvitationRepository invitations;
    public UploadController(@Value("${localite.media.directory:.localite-media}") String directory,
        AccessService access,StoredMediaRepository media,UserRepository users,EventMediaRepository memories,RsvpRepository rsvps,EventRepository events,EventInvitationRepository invitations) throws IOException {
        this.directory=Path.of(directory).toAbsolutePath().normalize();Files.createDirectories(this.directory);
        this.access=access;this.media=media;this.users=users;this.memories=memories;this.rsvps=rsvps;this.events=events;this.invitations=invitations;
    }
    @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public Map<String,Object> upload(@RequestParam MultipartFile file,@RequestParam String purpose,
        @RequestParam(required=false) Long eventId,@RequestParam(required=false) Long recipientId,Principal principal) throws IOException {
        User actor=access.actor(principal);
        if(!List.of("profile","cover","event","direct","voice","group","groupVoice").contains(purpose)) throw new IllegalArgumentException("Invalid upload purpose.");
        if(file.isEmpty() || file.getSize()>10*1024*1024) throw new IllegalArgumentException("Choose a file smaller than 10 MB.");
        Event event=null;User recipient=null;
        if("group".equals(purpose) || "groupVoice".equals(purpose)){
            if(eventId==null)throw new IllegalArgumentException("Choose an event.");
            event=access.participant(eventId,principal);
        }
        if("event".equals(purpose)){
            if(eventId==null)throw new IllegalArgumentException("Choose an event.");
            event=access.participant(eventId,principal);
            if(!event.getHost().getId().equals(actor.getId()) && rsvps.findByEventIdAndUserId(eventId,actor.getId())
                .filter(r->r.getStatus()==RsvpStatus.ATTENDED).isEmpty())
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the organizer and checked-in attendees can share memories.");
        }
        if("direct".equals(purpose)||"voice".equals(purpose)){
            if(recipientId==null)throw new IllegalArgumentException("Choose a recipient.");
            recipient=access.recipient(recipientId,principal);
        }
        byte[] bytes=file.getBytes();String type;
        if("voice".equals(purpose)||"groupVoice".equals(purpose)){
            boolean mp4=bytes.length>12 && new String(bytes,4,4,java.nio.charset.StandardCharsets.US_ASCII).equals("ftyp");
            boolean ogg=bytes.length>4 && new String(bytes,0,4,java.nio.charset.StandardCharsets.US_ASCII).equals("OggS");
            if(!mp4&&!ogg)throw new IllegalArgumentException("Unsupported recording format.");
            type=mp4?"audio/mp4":"audio/ogg";
        }else{
            try(var input=ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))){
                var readers=ImageIO.getImageReaders(input);
                if(!readers.hasNext())throw new IllegalArgumentException("Choose a JPEG or PNG image.");
                var reader=readers.next();
                try{
                    reader.setInput(input);
                    if((long)reader.getWidth(0)*reader.getHeight(0)>40_000_000L)throw new IllegalArgumentException("This image is too large.");
                    BufferedImage image=reader.read(0);
                    ByteArrayOutputStream clean=new ByteArrayOutputStream();
                    double scale=Math.min(1.0,2048.0/Math.max(image.getWidth(),image.getHeight()));
                    BufferedImage resized=new BufferedImage(Math.max(1,(int)(image.getWidth()*scale)),Math.max(1,(int)(image.getHeight()*scale)),BufferedImage.TYPE_INT_RGB);
                    java.awt.Graphics2D graphics=resized.createGraphics();
                    graphics.setColor(java.awt.Color.WHITE);graphics.fillRect(0,0,resized.getWidth(),resized.getHeight());
                    graphics.setRenderingHint(java.awt.RenderingHints.KEY_INTERPOLATION,java.awt.RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    graphics.drawImage(image,0,0,resized.getWidth(),resized.getHeight(),null);graphics.dispose();
                    if(!ImageIO.write(resized,"jpeg",clean))throw new IllegalArgumentException("Could not process this image.");
                    bytes=clean.toByteArray();
                    if(bytes.length>15*1024*1024)throw new IllegalArgumentException("Choose a smaller image.");
                }finally{reader.dispose();}
            }
            type="image/jpeg";
        }
        String id=UUID.randomUUID().toString();Path target=directory.resolve(id).normalize();
        StoredMedia stored=new StoredMedia();stored.setId(id);stored.setOwner(actor);stored.setRecipient(recipient);
        stored.setEvent(event);stored.setPurpose(purpose);stored.setContentType(type);stored.setSize(bytes.length);
        Files.write(target,bytes,StandardOpenOption.CREATE_NEW);
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization(){
            @Override public void afterCompletion(int status){
                if(status!=STATUS_COMMITTED)try{Files.deleteIfExists(target);}catch(IOException ignored){}
            }
        });
        media.save(stored);
        String url=ServletUriComponentsBuilder.fromCurrentRequestUri().path("/{id}").buildAndExpand(id).toUriString();
        stored.setUrl(url);
        if("profile".equals(purpose)){actor.setProfilePhotoUrl(url);users.save(actor);}
        if("event".equals(purpose))memories.save(new EventMedia(event,actor,url));
        return Map.of("id",id,"url",url,"contentType",type,"size",bytes.length);
    }
    @GetMapping("/{id}")
    public ResponseEntity<FileSystemResource> download(@PathVariable String id,Principal principal) {
        User actor=access.actor(principal);
        StoredMedia stored=media.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Media not found."));
        if(stored.getOwner().isBanned())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        boolean owner=stored.getOwner().getId().equals(actor.getId());
        if(!owner){
            if(access.blocked(actor.getId(),stored.getOwner().getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            switch(stored.getPurpose()){
                case "profile" -> {}
                case "cover" -> {
                    boolean visible=events.findByImageUrl(stored.getUrl()).stream().anyMatch(event->
                        event.getEventType()==null || !event.getEventType().toLowerCase().contains("private")
                        || event.getHost().getId().equals(actor.getId())
                        || rsvps.findByEventIdAndUserId(event.getId(),actor.getId()).filter(r->r.getStatus()!=RsvpStatus.DECLINED).isPresent()
                        || invitations.findByEventIdAndRecipientId(event.getId(),actor.getId()).filter(i->"PENDING".equals(i.getStatus())).isPresent());
                    if(!visible)throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }
                case "event","group","groupVoice" -> access.participant(stored.getEvent().getId(),principal);
                case "direct","voice" -> {
                    if(stored.getRecipient()==null || !stored.getRecipient().getId().equals(actor.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }
                default -> throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            }
        }
        Path target=directory.resolve(stored.getId()).normalize();
        if(!target.getParent().equals(directory) || !Files.isRegularFile(target))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(stored.getContentType()))
            .header("X-Content-Type-Options","nosniff").cacheControl(CacheControl.noStore())
            .body(new FileSystemResource(target));
    }
}
