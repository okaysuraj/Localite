package com.localite.backend.service;

import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccessService {
    private final UserRepository users;
    private final EventRepository events;
    private final RsvpRepository rsvps;
    private final UserBlockRepository blocks;
    private final EventInvitationRepository invitations;
    public AccessService(UserRepository users, EventRepository events, RsvpRepository rsvps, UserBlockRepository blocks,EventInvitationRepository invitations) {
        this.users = users; this.events = events; this.rsvps = rsvps; this.blocks = blocks;this.invitations=invitations;
    }
    public User actor(Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to continue.");
        User user = users.findByFirebaseUid(principal.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Profile unavailable. Sign in again."));
        if (user.isBanned()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account is unavailable.");
        return user;
    }
    public Event event(Long id) {
        return events.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found."));
    }
    public boolean canViewEvent(Event event,User viewer){
        if(event.getEventType()==null || !event.getEventType().toLowerCase().contains("private"))return true;
        if(viewer==null)return false;
        return event.getHost()!=null && event.getHost().getId().equals(viewer.getId())
            || rsvps.findByEventIdAndUserId(event.getId(),viewer.getId()).filter(r->r.getStatus()!=RsvpStatus.DECLINED).isPresent()
            || invitations.findByEventIdAndRecipientId(event.getId(),viewer.getId()).filter(invite->"PENDING".equals(invite.getStatus())).isPresent();
    }
    public Event host(Long id, Principal principal) {
        User user = actor(principal); Event event = event(id);
        if (event.getHost() == null || !event.getHost().getId().equals(user.getId()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the organizer can perform this action.");
        return event;
    }
    public Event participant(Long id, Principal principal) {
        User user = actor(principal); Event event = event(id);
        if (event.getHost() != null && event.getHost().getId().equals(user.getId())) return event;
        Rsvp rsvp = rsvps.findByEventIdAndUserId(id, user.getId()).orElse(null);
        if (rsvp == null || (rsvp.getStatus() != RsvpStatus.GOING && rsvp.getStatus() != RsvpStatus.ATTENDED))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Join this event to access its chat and attendees.");
        return event;
    }
    public boolean blocked(Long first, Long second) {
        return blocks.existsByBlockerIdAndBlockedId(first, second) || blocks.existsByBlockerIdAndBlockedId(second, first);
    }
    public User recipient(Long id, Principal principal) {
        User actor = actor(principal);
        User recipient = users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found."));
        if (recipient.isBanned() || blocked(actor.getId(), id))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Messaging with this member is unavailable.");
        return recipient;
    }
}
