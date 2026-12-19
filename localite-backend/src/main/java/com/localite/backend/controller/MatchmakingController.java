package com.localite.backend.controller;

import com.localite.backend.model.Event;
import com.localite.backend.model.User;
import com.localite.backend.model.MatchResult;
import com.localite.backend.model.Rsvp;
import com.localite.backend.repository.EventRepository;
import com.localite.backend.repository.UserRepository;
import com.localite.backend.repository.RsvpRepository;
import com.localite.backend.repository.MatchResultRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/matches")
@CrossOrigin(origins = "*")
public class MatchmakingController {

    private final UserRepository userRepository;
    private final com.localite.backend.service.AccessService access;
    private final EventRepository eventRepository;
    private final RsvpRepository rsvpRepository;
    private final MatchResultRepository matchResultRepository;

    public MatchmakingController(UserRepository userRepository, EventRepository eventRepository, RsvpRepository rsvpRepository, MatchResultRepository matchResultRepository, com.localite.backend.service.AccessService access) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.rsvpRepository = rsvpRepository;
        this.matchResultRepository = matchResultRepository;this.access=access;
    }

    @GetMapping("/users")
    public ResponseEntity<?> getSuggestedPartners(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<User> currentUserOpt = userRepository.findByFirebaseUid(principal.getName());
        if (currentUserOpt.isEmpty()) return ResponseEntity.status(401).body("User not found");

        User current = currentUserOpt.get();
        List<User> allUsers = userRepository.findAll();

        List<Map<String, Object>> scoredUsers = new ArrayList<>();

        for (User user : allUsers) {
            if (user.getId().equals(current.getId()) || user.isBanned() || access.blocked(current.getId(),user.getId())) continue;

            int score = calculateUserMatchScore(current, user);
            
            // Only suggest users with a score > 0
            if (score > 0) {
                var view=com.localite.backend.dto.ProfileView.publicProfile(user);view.put("matchScore",score);scoredUsers.add(view);
            }
        }

        // Sort by match score descending
        scoredUsers.sort((a, b) -> Integer.compare((int) b.get("matchScore"), (int) a.get("matchScore")));
        
        // Return top 10 matches
        return ResponseEntity.ok(scoredUsers.stream().limit(10).collect(Collectors.toList()));
    }

    @GetMapping("/events")
    public ResponseEntity<?> getSuggestedEvents(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<User> currentUserOpt = userRepository.findByFirebaseUid(principal.getName());
        if (currentUserOpt.isEmpty()) return ResponseEntity.status(401).body("User not found");

        User current = currentUserOpt.get();
        List<Event> allEvents = eventRepository.findAll();

        List<Map<String, Object>> scoredEvents = new ArrayList<>();

        for (Event event : allEvents) {
            if(!access.canViewEvent(event,current))continue;
            int score = calculateEventMatchScore(current, event);
            
            // Add a score attribute to event response
            Map<String, Object> eventMap = new HashMap<>();
            eventMap.put("id", event.getId());
            eventMap.put("title", event.getTitle());
            eventMap.put("category", event.getCategory());
            eventMap.put("location", event.getLocation());
            eventMap.put("date", event.getDate() != null ? event.getDate().toString() : null);
            eventMap.put("imageUrl", event.getImageUrl());
            eventMap.put("cost", event.getCost());
            eventMap.put("attendees", event.getAttendees());
            eventMap.put("maxAttendees", event.getMaxAttendees());
            eventMap.put("skillLevel", event.getSkillLevel());
            eventMap.put("matchScore", score);
            eventMap.put("host", Map.of("username", event.getHost().getUsername(), "id", event.getHost().getId()));
            
            scoredEvents.add(eventMap);
        }

        // Sort by score descending
        scoredEvents.sort((a, b) -> Integer.compare((int) b.get("matchScore"), (int) a.get("matchScore")));

        return ResponseEntity.ok(scoredEvents);
    }

    private int calculateUserMatchScore(User current, User other) {
        int score = 0;
        
        // Match sports interests
        if (current.getSportsInterests() != null && other.getSportsInterests() != null) {
            List<String> mySports = Arrays.asList(current.getSportsInterests().toLowerCase().split("\\s*,\\s*"));
            List<String> theirSports = Arrays.asList(other.getSportsInterests().toLowerCase().split("\\s*,\\s*"));
            for (String sport : mySports) {
                if (theirSports.contains(sport)) score += 30; // 30 points per matching sport
            }
        }
        
        // Match neighborhood
        if (current.getNeighborhood() != null && other.getNeighborhood() != null 
            && current.getNeighborhood().equalsIgnoreCase(other.getNeighborhood())) {
            score += 20;
        }

        // Match general interests
        if (current.getInterests() != null && other.getInterests() != null) {
            List<String> myInterests = Arrays.asList(current.getInterests().toLowerCase().split("\\s*,\\s*"));
            List<String> theirInterests = Arrays.asList(other.getInterests().toLowerCase().split("\\s*,\\s*"));
            for (String interest : myInterests) {
                if (theirInterests.contains(interest)) score += 10;
            }
        }

        return score;
    }

    private int calculateEventMatchScore(User current, Event event) {
        int score = 0;

        // Base score for all events
        score += 10;

        // Match category with user's sports interests
        if (current.getSportsInterests() != null && event.getCategory() != null) {
            List<String> mySports = Arrays.asList(current.getSportsInterests().toLowerCase().split("\\s*,\\s*"));
            if (mySports.contains(event.getCategory().toLowerCase())) {
                score += 50;
            }
        }

        // Location matching (rough neighborhood check for MVP)
        if (current.getNeighborhood() != null && event.getLocation() != null) {
            if (event.getLocation().toLowerCase().contains(current.getNeighborhood().toLowerCase())) {
                score += 30;
            }
        }

        return score;
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/events/{eventId}/teams")
    public ResponseEntity<?> assignTeam(Principal principal, @PathVariable Long eventId, @RequestBody Map<String, Object> payload) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        access.host(eventId, principal);
        Object rawUserId = payload.get("userId");
        Object rawTeam = payload.get("team");
        String targetUserIdStr = rawUserId == null ? null : String.valueOf(rawUserId).trim();
        String teamName = rawTeam == null ? null : String.valueOf(rawTeam).trim();

        if (targetUserIdStr == null || targetUserIdStr.isEmpty() || teamName == null || teamName.isEmpty() || teamName.length() > 80) {
            return ResponseEntity.badRequest().body("Missing userId or team");
        }

        Optional<Event> eventOpt = eventRepository.findById(eventId);
        if (eventOpt.isEmpty()) return ResponseEntity.notFound().build();

        // Find RSVP
        Optional<Rsvp> rsvpOpt = rsvpRepository.findByEventIdAndUserId(eventId, Long.valueOf(targetUserIdStr))
                .filter(r -> r.getStatus() == com.localite.backend.model.RsvpStatus.GOING || r.getStatus() == com.localite.backend.model.RsvpStatus.ATTENDED);

        if (rsvpOpt.isEmpty()) return ResponseEntity.badRequest().body("User has not RSVPed to this event");

        Rsvp rsvp = rsvpOpt.get();
        rsvp.setTeam(teamName);
        rsvpRepository.save(rsvp);

        return ResponseEntity.ok(Map.of("message", "Team assigned successfully", "team", teamName));
    }

    @PostMapping("/events/{eventId}/result")
    public ResponseEntity<?> submitMatchResult() {
        return ResponseEntity.status(410).body(Map.of("message","Submit confirmed results through /api/leaderboard/submit-result."));
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<?> getMatchHistory(@PathVariable Long userId, Principal principal) {
        User actor = access.actor(principal);
        if (!actor.getId().equals(userId)) {
            access.recipient(userId, principal);
        }
        List<MatchResult> history = matchResultRepository.findByWinnerIdOrLoserId(userId, userId);

        List<Map<String, Object>> response = new ArrayList<>();
        for (MatchResult res : history) {
            Event event = res.getEvent();
            if (event == null || !access.canViewEvent(event, actor)) continue;
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", res.getId());
            item.put("eventTitle", event.getTitle() == null ? "" : event.getTitle());
            item.put("category", event.getCategory() == null ? "" : event.getCategory());
            item.put("winner", res.getWinner().getUsername());
            item.put("loser", res.getLoser().getUsername());
            item.put("score", res.getScore() == null ? "" : res.getScore());
            item.put("date", event.getDate() == null ? "" : event.getDate().toString());
            response.add(item);
        }

        response.sort((a, b) -> String.valueOf(b.get("date")).compareTo(String.valueOf(a.get("date"))));

        return ResponseEntity.ok(response.stream().limit(100).toList());
    }
}
