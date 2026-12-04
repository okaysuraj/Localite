package com.localite.backend.model;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "connections")
public class Connection {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "requester_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"email", "firebaseUid", "phoneNumber", "publicProfile", "liveActivity", "preciseLocation", "pushInvitations", "pushMessages", "pushLocation", "safetyAlerts", "emailDigest", "admin", "banned", "badges", "profileBoostedUntil"})
    private User requester;

    @ManyToOne
    @JoinColumn(name = "receiver_id")
    @com.fasterxml.jackson.annotation.JsonIgnoreProperties({"email", "firebaseUid", "phoneNumber", "publicProfile", "liveActivity", "preciseLocation", "pushInvitations", "pushMessages", "pushLocation", "safetyAlerts", "emailDigest", "admin", "banned", "badges", "profileBoostedUntil"})
    private User receiver;

    @Enumerated(EnumType.STRING)
    private ConnectionStatus status;

    private LocalDateTime createdAt;

    public Connection() {
        this.createdAt = LocalDateTime.now();
    }

    public Connection(User requester, User receiver, ConnectionStatus status) {
        this.requester = requester;
        this.receiver = receiver;
        this.status = status;
        this.createdAt = LocalDateTime.now();
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getRequester() { return requester; }
    public void setRequester(User requester) { this.requester = requester; }

    public User getReceiver() { return receiver; }
    public void setReceiver(User receiver) { this.receiver = receiver; }

    public ConnectionStatus getStatus() { return status; }
    public void setStatus(ConnectionStatus status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
