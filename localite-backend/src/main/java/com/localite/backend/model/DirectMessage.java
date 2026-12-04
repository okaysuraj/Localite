package com.localite.backend.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "direct_messages")
public class DirectMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "sender_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"email", "firebaseUid", "phoneNumber", "publicProfile", "liveActivity", "preciseLocation", "pushInvitations", "pushMessages", "pushLocation", "safetyAlerts", "emailDigest", "admin", "banned", "badges", "profileBoostedUntil"})
    private User sender;

    @ManyToOne
    @JoinColumn(name = "receiver_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"email", "firebaseUid", "phoneNumber", "publicProfile", "liveActivity", "preciseLocation", "pushInvitations", "pushMessages", "pushLocation", "safetyAlerts", "emailDigest", "admin", "banned", "badges", "profileBoostedUntil"})
    private User receiver;

    @jakarta.persistence.Column(length=4000)
    private String content;
    
    private String messageType = "TEXT"; // TEXT, VOICE, LOCATION
    @jakarta.persistence.Column(length=2048) private String metadata; // URL for audio, or lat,lng for location

    private LocalDateTime sentAt;

    public DirectMessage() {
        this.sentAt = LocalDateTime.now();
    }

    public DirectMessage(User sender, User receiver, String content) {
        this.sender = sender;
        this.receiver = receiver;
        this.content = content;
        this.sentAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getSender() { return sender; }
    public void setSender(User sender) { this.sender = sender; }

    public User getReceiver() { return receiver; }
    public void setReceiver(User receiver) { this.receiver = receiver; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }

    public String getMessageType() { return messageType; }
    public void setMessageType(String messageType) { this.messageType = messageType; }

    public String getMetadata() { return metadata; }
    public void setMetadata(String metadata) { this.metadata = metadata; }
}
