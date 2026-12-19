package com.localite.backend.controller;

import com.localite.backend.model.Follow;
import com.localite.backend.model.User;
import com.localite.backend.repository.FollowRepository;
import com.localite.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class FollowController {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;
    private final com.localite.backend.service.AccessService access;

    public FollowController(FollowRepository followRepository, UserRepository userRepository, com.localite.backend.service.AccessService access) {
        this.followRepository = followRepository;
        this.userRepository = userRepository;this.access=access;
    }

    @PostMapping("/{userId}/follow")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> followUser(@PathVariable Long userId, Principal principal) {
        access.recipient(userId, principal);
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<User> followerOpt = userRepository.findByFirebaseUid(principal.getName());
        Optional<User> followingOpt = userRepository.findById(userId);

        if (followerOpt.isPresent() && followingOpt.isPresent()) {
            User follower = followerOpt.get();
            User following = followingOpt.get();

            if (follower.getId().equals(following.getId())) {
                return ResponseEntity.badRequest().body("You cannot follow yourself.");
            }

            if (followRepository.existsByFollowerIdAndFollowingId(follower.getId(), following.getId())) {
                return ResponseEntity.badRequest().body("Already following this user.");
            }

            Follow saved = followRepository.save(new Follow(follower, following));
            return ResponseEntity.ok(java.util.Map.of(
                    "id", saved.getId(),
                    "following", true,
                    "user", com.localite.backend.dto.ProfileView.publicProfile(following)
            ));
        }

        return ResponseEntity.badRequest().body("User not found");
    }

    @DeleteMapping("/{userId}/unfollow")
    public ResponseEntity<?> unfollowUser(@PathVariable Long userId, Principal principal) {
        if (principal == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<User> followerOpt = userRepository.findByFirebaseUid(principal.getName());
        if (followerOpt.isPresent()) {
            Optional<Follow> followOpt = followRepository.findByFollowerIdAndFollowingId(followerOpt.get().getId(), userId);
            if (followOpt.isPresent()) {
                followRepository.delete(followOpt.get());
                return ResponseEntity.ok("Unfollowed successfully.");
            } else {
                return ResponseEntity.badRequest().body("Not following this user.");
            }
        }
        return ResponseEntity.badRequest().body("User not found");
    }

    @GetMapping("/{userId}/followers")
    public ResponseEntity<?> getFollowers(@PathVariable Long userId, Principal principal) {
        User actor = access.actor(principal);
        if (!actor.getId().equals(userId)) access.recipient(userId, principal);
        List<User> followers = followRepository.findByFollowingId(userId).stream()
                .map(Follow::getFollower)
                .collect(Collectors.toList());
        return ResponseEntity.ok(followers.stream().filter(u -> !u.isBanned() && !access.blocked(actor.getId(), u.getId())).limit(100).map(com.localite.backend.dto.ProfileView::publicProfile).toList());
    }

    @GetMapping("/{userId}/following")
    public ResponseEntity<?> getFollowing(@PathVariable Long userId, Principal principal) {
        User actor = access.actor(principal);
        if (!actor.getId().equals(userId)) access.recipient(userId, principal);
        List<User> following = followRepository.findByFollowerId(userId).stream()
                .map(Follow::getFollowing)
                .collect(Collectors.toList());
        return ResponseEntity.ok(following.stream().filter(u -> !u.isBanned() && !access.blocked(actor.getId(), u.getId())).limit(100).map(com.localite.backend.dto.ProfileView::publicProfile).toList());
    }

    @GetMapping("/{userId}/is-following")
    public ResponseEntity<Boolean> isFollowing(@PathVariable Long userId, Principal principal) {
        if (principal == null) return ResponseEntity.ok(false);
        Optional<User> followerOpt = userRepository.findByFirebaseUid(principal.getName());
        if (followerOpt.isPresent()) {
            boolean exists = followRepository.existsByFollowerIdAndFollowingId(followerOpt.get().getId(), userId);
            return ResponseEntity.ok(exists);
        }
        return ResponseEntity.ok(false);
    }
}
