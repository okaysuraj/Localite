package com.localite.backend.controller;

import com.localite.backend.model.User;
import com.localite.backend.repository.UserRepository;
import com.google.firebase.auth.FirebaseToken;
import jakarta.persistence.EntityManager;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserRepository userRepository;
    private final EntityManager entityManager;

    public AuthController(UserRepository userRepository, EntityManager entityManager) {
        this.userRepository = userRepository;
        this.entityManager = entityManager;
    }

    @PostMapping("/sync-user")
    @Transactional
    public ResponseEntity<?> syncUser(@RequestBody SyncUserRequest request, Authentication authentication) {
        if (authentication == null || !(authentication.getDetails() instanceof FirebaseToken identity)) {
            return ResponseEntity.status(401).body("Sign in with Firebase first");
        }
        String firebaseUid = identity.getUid();
        if (identity.getEmail() == null || identity.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body("A sign-in email is required");
        }
        String email = identity.getEmail().trim().toLowerCase(Locale.ROOT);
        String requestedName = (request == null || request.username() == null) ? "" : request.username().trim();
        if (requestedName.length() > 80) {
            return ResponseEntity.badRequest().body("Your name must be 80 characters or fewer");
        }
        String profileName = requestedName.isEmpty() ? identity.getName() : requestedName;
        if (profileName == null || profileName.isBlank()) profileName = email.substring(0, email.indexOf('@'));
        final String name = profileName.trim().substring(0, Math.min(80, profileName.trim().length()));

        // Serialize first sign-in for this UID across devices without locking unrelated users.
        entityManager.createNativeQuery("SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(:uid, 0))")
                .setParameter("uid", firebaseUid).getSingleResult();
        User user = userRepository.findByFirebaseUid(firebaseUid).orElseGet(() -> {
            User newUser = new User(name, email, firebaseUid);
            String picture = identity.getPicture();
            if (picture != null && picture.startsWith("https://") && picture.length() <= 2048) {
                newUser.setProfilePhotoUrl(picture);
            }
            return userRepository.save(newUser);
        });
        
        if (user.isBanned()) {
            return ResponseEntity.status(403).body("Account is banned");
        }
        if (!email.equals(user.getEmail())) {
            user.setEmail(email);
            userRepository.save(user);
        }
        // Initialize the collection while its transaction is open for JSON serialization.
        user.getBadges().size();
        return ResponseEntity.ok(user);
    }

    public record SyncUserRequest(String username, String email) {}
}
