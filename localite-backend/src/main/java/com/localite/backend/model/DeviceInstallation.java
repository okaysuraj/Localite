package com.localite.backend.model;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
@Table(name="device_installations")
public class DeviceInstallation {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional=false) private User user;
    @Column(unique=true,length=4096,nullable=false) private String token;
    private Instant updatedAt=Instant.now();
    public Long getId(){return id;} public User getUser(){return user;} public void setUser(User user){this.user=user;}
    public String getToken(){return token;} public void setToken(String token){this.token=token;}
    public Instant getUpdatedAt(){return updatedAt;} public void setUpdatedAt(Instant time){updatedAt=time;}
}
