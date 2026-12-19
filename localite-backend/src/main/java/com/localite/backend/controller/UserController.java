package com.localite.backend.controller;

import com.localite.backend.model.Notification;
import com.localite.backend.model.Connection;
import com.localite.backend.model.ConnectionStatus;
import com.localite.backend.model.User;
import com.localite.backend.repository.ConnectionRepository;
import com.localite.backend.repository.NotificationRepository;
import com.localite.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*") // Allow requests from our React apps
public class UserController {

    private final UserRepository userRepository;
    private final com.localite.backend.service.AccessService access;
    private final com.localite.backend.service.NotificationService notifications;
    private final com.localite.backend.service.AccountDeletionService deletion;
    private final ConnectionRepository connectionRepository;
    private final NotificationRepository notificationRepository;
    private final com.localite.backend.repository.UserBlockRepository userBlockRepository;

    public UserController(UserRepository userRepository, ConnectionRepository connectionRepository, NotificationRepository notificationRepository, com.localite.backend.repository.UserBlockRepository userBlockRepository, com.localite.backend.service.AccessService access, com.localite.backend.service.NotificationService notifications, com.localite.backend.service.AccountDeletionService deletion) {
        this.userRepository = userRepository;
        this.connectionRepository = connectionRepository;
        this.notificationRepository = notificationRepository;
        this.userBlockRepository = userBlockRepository;this.access=access;this.notifications=notifications;this.deletion=deletion;
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        // With Firebase, principal.getName() is the firebaseUid
        Optional<User> userOpt = userRepository.findByFirebaseUid(principal.getName());
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (user.isBanned()) return ResponseEntity.status(403).body("Account is banned");
            user.getBadges().size();
            return ResponseEntity.ok(user);
        }

        return ResponseEntity.notFound().build();
    }

    @GetMapping("/{id}")
    public Map<String,Object> getUserById(@PathVariable Long id, Principal principal) {
        return com.localite.backend.dto.ProfileView.publicProfile(access.recipient(id,principal));
    }

    @org.springframework.transaction.annotation.Transactional
    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(@RequestBody com.localite.backend.dto.ProfileUpdate updatedUser, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        // With Firebase, principal.getName() is the firebaseUid
        Optional<User> userOpt = userRepository.findByFirebaseUid(principal.getName());
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (user.isBanned()) return ResponseEntity.status(403).body("Account is banned");
            if (updatedUser.username() != null) {
                String value = updatedUser.username().trim();
                if (value.length() > 80 || value.isBlank()) throw new IllegalArgumentException("Invalid username.");
                user.setUsername(value);
            }
            if (updatedUser.bio() != null) {
                String value = updatedUser.bio().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid bio.");
                user.setBio(value);
            }
            if (updatedUser.neighborhood() != null) {
                String value = updatedUser.neighborhood().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid neighborhood.");
                user.setNeighborhood(value);
            }
            if (updatedUser.sportsInterests() != null) {
                String value = updatedUser.sportsInterests().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid sportsInterests.");
                user.setSportsInterests(value);
            }
            if (updatedUser.interests() != null) {
                String value = updatedUser.interests().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid interests.");
                user.setInterests(value);
            }
            if (updatedUser.gender() != null) {
                String value = updatedUser.gender().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid gender.");
                user.setGender(value);
            }
            if (updatedUser.profilePhotoUrl() != null) {
                String value = updatedUser.profilePhotoUrl().trim();
                boolean allowed = value.isEmpty() || value.startsWith("https://") || value.startsWith("http://") || value.startsWith("/api/media/");
                if (!allowed || value.length() > 2048) throw new IllegalArgumentException("Invalid profilePhotoUrl.");
                user.setProfilePhotoUrl(value);
            }
            if (updatedUser.lookingFor() != null) {
                String value = updatedUser.lookingFor().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid lookingFor.");
                user.setLookingFor(value);
            }
            if (updatedUser.availability() != null) {
                String value = updatedUser.availability().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid availability.");
                user.setAvailability(value);
            }
            if (updatedUser.instagramHandle() != null) {
                String value = updatedUser.instagramHandle().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid instagramHandle.");
                user.setInstagramHandle(value);
            }
            if (updatedUser.twitterHandle() != null) {
                String value = updatedUser.twitterHandle().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid twitterHandle.");
                user.setTwitterHandle(value);
            }
            if (updatedUser.linkedinHandle() != null) {
                String value = updatedUser.linkedinHandle().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid linkedinHandle.");
                user.setLinkedinHandle(value);
            }
            if (updatedUser.phoneNumber() != null) {
                String value = updatedUser.phoneNumber().trim();
                if (value.length() > 255) throw new IllegalArgumentException("Invalid phoneNumber.");
                if(!java.util.Objects.equals(user.getPhoneNumber(),value))user.setPhoneVerified(false);
                user.setPhoneNumber(value);
            }
            if (updatedUser.age() != null) {
                if (updatedUser.age() < 13 || updatedUser.age() > 120) throw new IllegalArgumentException("Age must be between 13 and 120.");
                user.setAge(updatedUser.age());
            }
            if (updatedUser.publicProfile() != null) user.setPublicProfile(updatedUser.publicProfile());
            if (updatedUser.liveActivity() != null) user.setLiveActivity(updatedUser.liveActivity());
            if (updatedUser.preciseLocation() != null) user.setPreciseLocation(updatedUser.preciseLocation());
            if (updatedUser.pushInvitations() != null) user.setPushInvitations(updatedUser.pushInvitations());
            if (updatedUser.pushMessages() != null) user.setPushMessages(updatedUser.pushMessages());
            if (updatedUser.pushLocation() != null) user.setPushLocation(updatedUser.pushLocation());
            if (updatedUser.safetyAlerts() != null) user.setSafetyAlerts(updatedUser.safetyAlerts());
            if (updatedUser.emailDigest() != null) {
                if (!List.of("daily", "weekly", "never").contains(updatedUser.emailDigest())) throw new IllegalArgumentException("Invalid email digest preference.");
                user.setEmailDigest(updatedUser.emailDigest());
            }
            userRepository.save(user);
            user.getBadges().size();
            return ResponseEntity.ok(user);
        }

        return ResponseEntity.notFound().build();
    }

    @PostMapping("/verify-identity")
    public ResponseEntity<?> verifyIdentity(Principal principal) {
        access.actor(principal);
        return ResponseEntity.status(503).body(Map.of("message","Document verification is not available. Your account has not been marked verified."));
    }
    @PostMapping("/verify-phone")
    public ResponseEntity<?> verifyPhone(org.springframework.security.core.Authentication authentication) {
        User user=access.actor(authentication);
        if(!(authentication.getDetails() instanceof com.google.firebase.auth.FirebaseToken token)
            || !(token.getClaims().get("phone_number") instanceof String phone))
            return ResponseEntity.status(403).body(Map.of("message","Link and verify your phone number through Firebase first."));
        user.setPhoneNumber(phone);user.setPhoneVerified(true);userRepository.save(user);
        return ResponseEntity.ok(Map.of("verified",true));
    }

    @GetMapping
    public ResponseEntity<?> getAllUsers(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        User actor = access.actor(principal);
        List<User> users = userRepository.findAll();
        // Return stripped down user objects
        List<Map<String, Object>> response = users.stream()
            .filter(u -> !u.isBanned() && !principal.getName().equals(u.getFirebaseUid()) && !access.blocked(actor.getId(),u.getId()))
            .limit(100)
            .map(com.localite.backend.dto.ProfileView::publicProfile)
            .collect(Collectors.toList());
            
        return ResponseEntity.ok(response);
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/{id}/connect")
    public ResponseEntity<?> sendConnectionRequest(@PathVariable Long id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> requesterOpt = userRepository.findByFirebaseUid(principal.getName());
        Optional<User> receiverOpt = userRepository.findById(id);
        
        if (requesterOpt.isPresent() && receiverOpt.isPresent()) {
            User requester = requesterOpt.get();
            User receiver = access.recipient(id,principal);
            access.actor(principal);
            
            if (requester.getId().equals(receiver.getId())) {
                return ResponseEntity.badRequest().body("Cannot connect with yourself");
            }
            
            Optional<Connection> existing1 = connectionRepository.findByRequesterIdAndReceiverId(requester.getId(), receiver.getId());
            Optional<Connection> existing2 = connectionRepository.findByRequesterIdAndReceiverId(receiver.getId(), requester.getId());
            
            if (existing1.isPresent() || existing2.isPresent()) {
                return ResponseEntity.badRequest().body("Connection request already exists");
            }
            
            Connection connection = new Connection(requester, receiver, ConnectionStatus.PENDING);
            connectionRepository.save(connection);
            
            // Create notification for receiver
            notifications.create(receiver, requester.getUsername()+" sent you a connection request.","CONNECTION","MessagesInbox",null);
            
            return ResponseEntity.ok("Connection request sent");
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/connections")
    public List<Map<String,Object>> getConnections(Principal principal){
        User actor=access.actor(principal);
        java.util.Set<User> peers=new java.util.LinkedHashSet<>();
        connectionRepository.findByRequesterIdAndStatus(actor.getId(),ConnectionStatus.ACCEPTED).forEach(c->peers.add(c.getReceiver()));
        connectionRepository.findByReceiverIdAndStatus(actor.getId(),ConnectionStatus.ACCEPTED).forEach(c->peers.add(c.getRequester()));
        return peers.stream().filter(u->!u.isBanned()&&!access.blocked(actor.getId(),u.getId())).limit(100).map(com.localite.backend.dto.ProfileView::publicProfile).toList();
    }

    @GetMapping("/connections/pending")
    public ResponseEntity<?> getPendingRequests(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> userOpt = userRepository.findByFirebaseUid(principal.getName());
        if (userOpt.isPresent()) {
            List<Connection> requests = connectionRepository.findByReceiverIdAndStatus(userOpt.get().getId(), ConnectionStatus.PENDING);
            List<Map<String, Object>> response = requests.stream()
                .map(req -> Map.<String, Object>of(
                    "connectionId", req.getId(),
                    "requesterId", req.getRequester().getId(),
                    "requesterName", req.getRequester().getUsername()
                )).collect(Collectors.toList());
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.notFound().build();
    }

    @org.springframework.transaction.annotation.Transactional
    @PutMapping("/connections/{connectionId}/accept")
    public ResponseEntity<?> acceptConnection(@PathVariable Long connectionId, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> userOpt = userRepository.findByFirebaseUid(principal.getName());
        Optional<Connection> connOpt = connectionRepository.findById(connectionId);
        
        if (userOpt.isPresent() && connOpt.isPresent()) {
            Connection connection = connOpt.get();
            if (connection.getReceiver().getId().equals(userOpt.get().getId())) {
                connection.setStatus(ConnectionStatus.ACCEPTED);
                connectionRepository.save(connection);
                
                // Notify requester
                notifications.create(connection.getRequester(), userOpt.get().getUsername()+" accepted your connection request.","CONNECTION","MessagesInbox",null);
                
                return ResponseEntity.ok("Connection accepted");
            }
        }
        return ResponseEntity.badRequest().body("Invalid request");
    }

    @org.springframework.transaction.annotation.Transactional
    @DeleteMapping("/connections/{connectionId}/decline")
    public ResponseEntity<?> declineConnection(@PathVariable Long connectionId, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> userOpt = userRepository.findByFirebaseUid(principal.getName());
        Optional<Connection> connOpt = connectionRepository.findById(connectionId);
        
        if (userOpt.isPresent() && connOpt.isPresent()) {
            Connection connection = connOpt.get();
            if (connection.getReceiver().getId().equals(userOpt.get().getId())) {
                connectionRepository.delete(connection);
                return ResponseEntity.ok("Connection declined");
            }
        }
        return ResponseEntity.badRequest().body("Invalid request");
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/{id}/block")
    public ResponseEntity<?> blockUser(@PathVariable Long id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> blockerOpt = userRepository.findByFirebaseUid(principal.getName());
        Optional<User> blockedOpt = userRepository.findById(id);

        if (blockerOpt.isPresent() && blockedOpt.isPresent()) {
            User blocker = blockerOpt.get();
            User blocked = blockedOpt.get();

            if (blocker.getId().equals(blocked.getId())) {
                return ResponseEntity.badRequest().body("You cannot block yourself");
            }

            if (!userBlockRepository.existsByBlockerIdAndBlockedId(blocker.getId(), blocked.getId())) {
                userBlockRepository.save(new com.localite.backend.model.UserBlock(blocker, blocked));
            }
            return ResponseEntity.ok(Map.of("message", "User blocked successfully"));
        }
        return ResponseEntity.notFound().build();
    }

    @org.springframework.transaction.annotation.Transactional
    @DeleteMapping("/{id}/unblock")
    public ResponseEntity<?> unblockUser(@PathVariable Long id, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> blockerOpt = userRepository.findByFirebaseUid(principal.getName());
        if (blockerOpt.isPresent()) {
            Optional<com.localite.backend.model.UserBlock> blockOpt = userBlockRepository.findByBlockerIdAndBlockedId(blockerOpt.get().getId(), id);
            if (blockOpt.isPresent()) {
                userBlockRepository.delete(blockOpt.get());
                return ResponseEntity.ok(Map.of("message", "User unblocked successfully"));
            }
        }
        return ResponseEntity.badRequest().body("Block record not found");
    }

    @GetMapping("/blocked")
    public ResponseEntity<?> getBlockedUsers(Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");
        
        Optional<User> blockerOpt = userRepository.findByFirebaseUid(principal.getName());
        if (blockerOpt.isPresent()) {
            List<com.localite.backend.model.UserBlock> blocks = userBlockRepository.findByBlockerId(blockerOpt.get().getId());
            List<Map<String, Object>> response = blocks.stream().map(b -> Map.<String, Object>of(
                "id", b.getBlocked().getId(),
                "username", b.getBlocked().getUsername(),
                "blockedAt", b.getCreatedAt().toString()
            )).collect(Collectors.toList());
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/me")
    public ResponseEntity<?> deleteMyAccount(org.springframework.security.core.Authentication authentication) {
        deletion.request(authentication);
        return ResponseEntity.accepted().body(Map.of("message","Account access removed. Identity deletion has been queued."));
    }
}
