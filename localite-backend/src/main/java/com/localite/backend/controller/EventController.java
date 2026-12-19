package com.localite.backend.controller;

import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.*;
import com.localite.backend.dto.ProfileView;
import java.security.Principal;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/events")
public class EventController {
    private final EventRepository events;
    private final EventInvitationRepository invitations;
    private final UserRepository users;
    private final NotificationService notifications;
    private final RsvpRepository rsvps;
    private final EventDiscoveryService discovery;
    private final EventScheduleService schedule;
    private final AccessService access;
    private final jakarta.persistence.EntityManager entityManager;
    private final java.nio.file.Path mediaDirectory;
    public EventController(EventRepository events, UserRepository users, RsvpRepository rsvps,
        EventDiscoveryService discovery, EventScheduleService schedule, AccessService access, jakarta.persistence.EntityManager entityManager,@org.springframework.beans.factory.annotation.Value("${localite.media.directory:.localite-media}") String mediaDirectory,NotificationService notifications,EventInvitationRepository invitations) {
        this.events=events; this.users=users; this.rsvps=rsvps; this.discovery=discovery; this.schedule=schedule; this.access=access;
        this.entityManager=entityManager;this.mediaDirectory=java.nio.file.Path.of(mediaDirectory).toAbsolutePath().normalize();this.notifications=notifications;this.invitations=invitations;
    }
    private boolean visible(Event event,User viewer){return access.canViewEvent(event,viewer);}
    @GetMapping
    public List<Event> all(@RequestParam(required=false) String category, @RequestParam(required=false) Double lat,
        @RequestParam(required=false) Double lng, @RequestParam(defaultValue="10") Double radius,
        @RequestParam(required=false) String timeFilter, @RequestParam(required=false) String eventType,
        @RequestParam(required=false) String priceFilter, @RequestParam(required=false) String q,
        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="50") int limit, Principal principal) {
        User viewer = principal == null ? null : access.actor(principal);
        if (!Double.isFinite(radius) || radius <= 0 || radius > 200 || page < 0 || page > 10000 || limit < 1 || limit > 100)
            throw new IllegalArgumentException("Invalid event filters.");
        if((lat==null)!=(lng==null) || lat!=null && (!Double.isFinite(lat)||Math.abs(lat)>90||!Double.isFinite(lng)||Math.abs(lng)>180))throw new IllegalArgumentException("Invalid coordinates.");
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return discovery.findEvents(category, lat, lng, radius, timeFilter, eventType, priceFilter).stream()
            .filter(e -> visible(e,viewer))
            .filter(e -> query.isEmpty() || (Objects.toString(e.getTitle(),"")+" "+Objects.toString(e.getLocation(),"")).toLowerCase(Locale.ROOT).contains(query))
            .skip((long)page*limit).limit(limit).toList();
    }
    @GetMapping("/recommended")
    public List<Event> recommended(Principal principal) {
        User viewer=access.actor(principal);
        return discovery.recommendEvents(viewer).stream().filter(e->visible(e,viewer)).limit(50).toList();
    }
    @GetMapping("/{eventId}")
    public Event get(@PathVariable Long eventId, Principal principal) {
        Event event=access.event(eventId);
        if (!visible(event, principal==null?null:access.actor(principal)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"This event is private.");
        return event;
    }
    @GetMapping("/my-events")
    public List<Event> mine(@RequestParam(defaultValue="hosted") String kind, Principal principal) {
        User actor=access.actor(principal);
        if ("joined".equals(kind)) return java.util.stream.Stream.concat(
            rsvps.findByUserId(actor.getId()).stream().filter(r->r.getStatus()!=RsvpStatus.DECLINED).map(Rsvp::getEvent),
            invitations.findByRecipientIdAndStatus(actor.getId(),"PENDING").stream().map(EventInvitation::getEvent))
            .distinct().sorted(Comparator.comparing(Event::getDate).reversed()).limit(100).toList();
        return events.findByHostId(actor.getId()).stream().sorted(Comparator.comparing(Event::getDate).reversed()).limit(100).toList();
    }
    public record EventInput(String title,String description,String category,String skillLevel,Double cost,
        String rules,String eventType,LocalDateTime date,String location,Integer maxAttendees,String imageUrl,
        Double latitude,Double longitude,String recurrence,LocalDateTime recurrenceEndDate) {}
    private void fill(Event event, EventInput input) {
        if (input.title()==null || input.title().isBlank() || input.title().length()>150
            || input.date()==null || input.location()==null || input.location().isBlank() || input.location().length()>255)
            throw new IllegalArgumentException("Title, a valid date, and location are required.");
        if (input.maxAttendees()!=null && (input.maxAttendees()<0 || input.maxAttendees()>100000))
            throw new IllegalArgumentException("Invalid capacity.");
        if (input.cost()!=null && (!Double.isFinite(input.cost()) || input.cost()<0))
            throw new IllegalArgumentException("Invalid event cost.");
        for (String value : new String[]{input.description(),input.rules(),input.category(),input.skillLevel()})
            if(value!=null && value.length()>255) throw new IllegalArgumentException("Event text must be at most 255 characters.");
        if (input.imageUrl()!=null && !input.imageUrl().isBlank()) {
            String url = input.imageUrl().trim();
            boolean allowed = url.startsWith("https://") || url.startsWith("http://") || url.startsWith("/api/media/");
            if (!allowed || url.length() > 2048) throw new IllegalArgumentException("Invalid cover image.");
        }
        if(input.latitude()!=null && (!Double.isFinite(input.latitude()) || Math.abs(input.latitude())>90)
            || input.longitude()!=null && (!Double.isFinite(input.longitude()) || Math.abs(input.longitude())>180))
            throw new IllegalArgumentException("Invalid coordinates.");
        event.setTitle(input.title().trim()); event.setDescription(input.description()); event.setCategory(input.category());
        event.setSkillLevel(input.skillLevel()); event.setCost(input.cost()==null?0:input.cost()); event.setRules(input.rules());
        event.setEventType(input.eventType()==null?"Public":input.eventType()); event.setDate(input.date());
        event.setLocation(input.location().trim()); event.setMaxAttendees(input.maxAttendees()==null?0:input.maxAttendees());
        event.setImageUrl(input.imageUrl()); event.setLatitude(input.latitude()); event.setLongitude(input.longitude());
        String repeat=input.recurrence()==null?"NONE":input.recurrence();
        if(!List.of("NONE","DAILY","WEEKLY","MONTHLY").contains(repeat)) throw new IllegalArgumentException("Invalid repeat schedule.");
        if(!"NONE".equals(repeat) && (input.recurrenceEndDate()==null || input.recurrenceEndDate().isBefore(input.date())))
            throw new IllegalArgumentException("Repeat end date must follow the event date.");
        event.setRecurrence(repeat); event.setRecurrenceEndDate(input.recurrenceEndDate());
    }
    private void awardActivity(User user,int points){
        user.setXp((int)Math.min(Integer.MAX_VALUE,(long)user.getXp()+points));
        var badges=user.getBadges();
        if(user.getEventsHosted()>=5 && !badges.contains("Super Host"))badges.add("Super Host");
        if(user.getXp()>=1000 && !badges.contains("Local Legend"))badges.add("Local Legend");
        var today=java.time.LocalDate.now();var previous=user.getLastActivityDate();
        if(previous==null || !previous.equals(today)){
            user.setCurrentStreak(previous!=null && previous.equals(today.minusDays(1))?user.getCurrentStreak()+1:1);
            user.setLongestStreak(Math.max(user.getLongestStreak(),user.getCurrentStreak()));user.setLastActivityDate(today);
        }
    }
    @PostMapping
    @Transactional
    public Event create(@RequestBody EventInput input, Principal principal) {
        User actor=access.actor(principal); Event event=new Event(); fill(event,input); event.setHost(actor);
        Event saved=schedule.saveEvent(event); actor.setEventsHosted(actor.getEventsHosted()+1); awardActivity(actor,150); actor.setTrustScore(actor.getTrustScore()+10); users.save(actor); return saved;
    }
    @PutMapping("/{eventId}")
    @Transactional
    public Event update(@PathVariable Long eventId, @RequestBody EventInput input, Principal principal) {
        Event event=access.host(eventId,principal);
        EventInput merged=new EventInput(input.title()==null?event.getTitle():input.title(),input.description()==null?event.getDescription():input.description(),
            input.category()==null?event.getCategory():input.category(),input.skillLevel()==null?event.getSkillLevel():input.skillLevel(),input.cost()==null?event.getCost():input.cost(),
            input.rules()==null?event.getRules():input.rules(),input.eventType()==null?event.getEventType():input.eventType(),input.date()==null?event.getDate():input.date(),
            input.location()==null?event.getLocation():input.location(),input.maxAttendees()==null?event.getMaxAttendees():input.maxAttendees(),input.imageUrl()==null?event.getImageUrl():input.imageUrl(),
            input.latitude()==null?event.getLatitude():input.latitude(),input.longitude()==null?event.getLongitude():input.longitude(),"NONE",null);
        if (input.maxAttendees() != null && input.maxAttendees() > 0 && input.maxAttendees() < event.getAttendees()) {
            throw new IllegalArgumentException("Capacity cannot be less than current confirmed attendees.");
        }
        fill(event,merged);return events.save(event);
    }
    @DeleteMapping("/{eventId}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long eventId, Principal principal) {
        Event event=access.host(eventId,principal);
        if(event.getDate().isBefore(LocalDateTime.now()))throw new IllegalArgumentException("Past gatherings keep their history and cannot be deleted.");
        List<String> files=entityManager.createQuery("select m.id from StoredMedia m where m.event.id = :id",String.class).setParameter("id",eventId).getResultList();
        for (String entity : List.of("Message","Review","MatchResult","EventMedia","StoredMedia","EventInvitation","Rsvp"))
            entityManager.createQuery("delete from "+entity+" child where child.event.id = :eventId")
                .setParameter("eventId",eventId).executeUpdate();
        events.delete(event);
        org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization(){
            @Override public void afterCommit(){for(String id:files){var file=mediaDirectory.resolve(id).normalize();if(file.getParent().equals(mediaDirectory))try{java.nio.file.Files.deleteIfExists(file);}catch(java.io.IOException ignored){}}}
        });
        return ResponseEntity.ok(Map.of("message","Event deleted."));
    }
    private Map<String,Object> ticket(Rsvp rsvp) {
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("ticketId",rsvp.getTicketId()); result.put("status",rsvp.getStatus()); result.put("eventId",rsvp.getEventId());
        result.put("checkedIn",rsvp.isCheckedIn()); result.put("team",rsvp.getTeam()); return result;
    }
    @PostMapping("/{eventId}/rsvp")
    @Transactional
    public Map<String,Object> join(@PathVariable Long eventId, Principal principal) {
        User actor=access.actor(principal);
        Event event=events.findLockedById(eventId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Event not found."));
        if(event.getCost()!=null && event.getCost()>0)
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Paid booking is not available yet. No payment has been taken.");
        if(event.getHost().getId().equals(actor.getId())) throw new IllegalArgumentException("You organize this event.");
        Rsvp rsvp=rsvps.findByEventIdAndUserId(eventId,actor.getId()).orElse(null);
        EventInvitation invitation=invitations.findByEventIdAndRecipientId(eventId,actor.getId()).orElse(null);
        if(event.getEventType()!=null && event.getEventType().toLowerCase().contains("private") && (rsvp==null || rsvp.getStatus()==RsvpStatus.DECLINED) && (invitation==null || !"PENDING".equals(invitation.getStatus())))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"An invitation is required for this private event.");
        if(rsvp!=null && rsvp.getStatus()!=RsvpStatus.DECLINED) return ticket(rsvp);
        RsvpStatus status=event.getMaxAttendees()>0 && event.getAttendees()>=event.getMaxAttendees()?RsvpStatus.WAITLIST:RsvpStatus.GOING;
        if(rsvp==null) rsvp=new Rsvp(event,actor,status); else rsvp.setStatus(status);
        if(status==RsvpStatus.GOING){event.setAttendees(event.getAttendees()+1);events.save(event);}
        rsvps.save(rsvp);
        if(invitation!=null){invitation.setStatus("ACCEPTED");invitations.save(invitation);}
        notifications.create(event.getHost(),actor.getUsername()+" requested a place at your event.","EVENT","EventDetail",eventId);
        return ticket(rsvp);
    }
    @DeleteMapping("/{eventId}/rsvp")
    @Transactional
    public ResponseEntity<?> cancel(@PathVariable Long eventId, Principal principal) {
        User actor=access.actor(principal); Event event=events.findLockedById(eventId).orElseThrow();
        Rsvp rsvp=rsvps.findByEventIdAndUserId(eventId,actor.getId()).orElseThrow(()->new IllegalArgumentException("No reservation found."));
        if(rsvp.getStatus()==RsvpStatus.ATTENDED) throw new IllegalArgumentException("Attendance history cannot be cancelled.");
        if(rsvp.getStatus()==RsvpStatus.GOING) event.setAttendees(Math.max(0,event.getAttendees()-1));
        rsvp.setStatus(RsvpStatus.DECLINED); rsvps.save(rsvp); events.save(event);
        return ResponseEntity.ok(Map.of("message","Reservation cancelled."));
    }
    @GetMapping("/{eventId}/ticket")
    public Map<String,Object> myTicket(@PathVariable Long eventId, Principal principal) {
        User actor=access.actor(principal);
        var rsvp=rsvps.findByEventIdAndUserId(eventId,actor.getId());
        if(rsvp.isPresent())return ticket(rsvp.get());
        if(invitations.findByEventIdAndRecipientId(eventId,actor.getId()).filter(i->"PENDING".equals(i.getStatus())).isPresent())
            return Map.of("status","INVITED","eventId",eventId);
        throw new ResponseStatusException(HttpStatus.NOT_FOUND,"You have not joined this event.");
    }
    @PostMapping("/{eventId}/invite/{userId}")
    @Transactional
    public Map<String,Object> invite(@PathVariable Long eventId,@PathVariable Long userId,Principal principal){
        Event event=access.host(eventId,principal);events.findLockedById(eventId).orElseThrow();User member=access.recipient(userId,principal);
        if(event.getHost().getId().equals(userId))throw new IllegalArgumentException("Choose another member.");
        if(rsvps.findByEventIdAndUserId(eventId,userId).isPresent())throw new IllegalArgumentException("This member already has a reservation.");
        if(invitations.findByEventIdAndRecipientId(eventId,userId).isPresent())return Map.of("invited",true);
        EventInvitation invitation=new EventInvitation();invitation.setEvent(event);invitation.setRecipient(member);invitations.save(invitation);
        notifications.create(member,"You have an event invitation.","EVENT","EventDetail",eventId);
        return Map.of("invited",true);
    }

    @GetMapping("/{eventId}/rsvps")
    public List<Map<String,Object>> attendees(@PathVariable Long eventId, Principal principal) {
        Event event=access.participant(eventId,principal); User actor=access.actor(principal);
        boolean host=event.getHost().getId().equals(actor.getId());
        return rsvps.findByEventId(eventId).stream().limit(100).map(r->{
            Map<String,Object> view=new LinkedHashMap<>();
            view.put("id",r.getId()); view.put("user",ProfileView.publicProfile(r.getUser())); view.put("status",r.getStatus());
            view.put("checkedIn",r.isCheckedIn()); view.put("team",r.getTeam());
            if(host || r.getUser().getId().equals(actor.getId())) view.put("ticketId",r.getTicketId());
            return view;
        }).toList();
    }
    @PostMapping("/{eventId}/checkin/{ticketId}")
    @Transactional
    public ResponseEntity<?> checkIn(@PathVariable Long eventId,@PathVariable String ticketId,Principal principal) {
        access.host(eventId,principal);
        Rsvp rsvp=rsvps.findLockedByTicketId(ticketId).orElseThrow(()->new IllegalArgumentException("Invalid ticket."));
        if(!rsvp.getEventId().equals(eventId)) throw new IllegalArgumentException("Ticket belongs to another event.");
        if(rsvp.getStatus()==RsvpStatus.ATTENDED) return ResponseEntity.ok(Map.of("message","Already checked in."));
        if(rsvp.getStatus()!=RsvpStatus.GOING) throw new IllegalArgumentException("Only confirmed tickets can check in.");
        rsvp.setStatus(RsvpStatus.ATTENDED); rsvp.setCheckedIn(true); rsvps.save(rsvp);
        User attendee=rsvp.getUser(); attendee.setEventsAttended(attendee.getEventsAttended()+1);
        attendee.setTrustScore(attendee.getTrustScore()+5); awardActivity(attendee,50); users.save(attendee);
        return ResponseEntity.ok(Map.of("message","Checked in "+attendee.getUsername()+"."));
    }
    @PostMapping("/{eventId}/rsvp/{userId}/{action}")
    @Transactional
    public Map<String,Object> waitlist(@PathVariable Long eventId,@PathVariable Long userId,@PathVariable String action,Principal principal) {
        access.host(eventId,principal); Event event=events.findLockedById(eventId).orElseThrow();
        if(!List.of("approve","reject").contains(action)) throw new IllegalArgumentException("Invalid waitlist action.");
        Rsvp rsvp=rsvps.findByEventIdAndUserId(eventId,userId).orElseThrow(()->new IllegalArgumentException("Reservation not found."));
        if(rsvp.getStatus()!=RsvpStatus.WAITLIST) throw new IllegalArgumentException("This reservation is not waiting.");
        if("approve".equals(action)) {
            if(event.getMaxAttendees()>0 && event.getAttendees()>=event.getMaxAttendees())
                throw new IllegalArgumentException("Increase event capacity before approving another attendee.");
            rsvp.setStatus(RsvpStatus.GOING);event.setAttendees(event.getAttendees()+1);events.save(event);
        } else rsvp.setStatus(RsvpStatus.DECLINED);
        rsvps.save(rsvp);
        notifications.create(rsvp.getUser(),"Your event reservation was "+("approve".equals(action)?"confirmed.":"declined."),"EVENT","EventDetail",eventId);
        return ticket(rsvp);
    }
}
