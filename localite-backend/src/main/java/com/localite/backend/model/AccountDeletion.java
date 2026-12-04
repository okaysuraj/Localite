package com.localite.backend.model;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="account_deletions")
public class AccountDeletion {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(unique=true,nullable=false) private String firebaseUid;
    @Column(columnDefinition="text") private String profileMedia;
    public String getProfileMedia(){return profileMedia;} public void setProfileMedia(String value){profileMedia=value;}
    private String status="PENDING";
    private Instant nextAttempt=Instant.now();
    private int attempts;
    public Long getId(){return id;} public String getFirebaseUid(){return firebaseUid;} public void setFirebaseUid(String value){firebaseUid=value;}
    public String getStatus(){return status;} public void setStatus(String value){status=value;}
    public Instant getNextAttempt(){return nextAttempt;} public void setNextAttempt(Instant value){nextAttempt=value;}
    public int getAttempts(){return attempts;} public void setAttempts(int value){attempts=value;}
}
