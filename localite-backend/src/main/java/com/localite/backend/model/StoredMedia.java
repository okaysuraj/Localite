package com.localite.backend.model;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="stored_media")
public class StoredMedia {
    @Id private String id;
    @ManyToOne(optional=false) private User owner;
    @ManyToOne private User recipient;
    @ManyToOne private Event event;
    @Column(length=2048) private String url;
    public String getUrl(){return url;} public void setUrl(String value){url=value;}
    private String purpose;
    private String contentType;
    private long size;
    private Instant createdAt=Instant.now();
    public String getId(){return id;} public void setId(String value){id=value;}
    public User getOwner(){return owner;} public void setOwner(User value){owner=value;}
    public User getRecipient(){return recipient;} public void setRecipient(User value){recipient=value;}
    public Event getEvent(){return event;} public void setEvent(Event value){event=value;}
    public String getPurpose(){return purpose;} public void setPurpose(String value){purpose=value;}
    public String getContentType(){return contentType;} public void setContentType(String value){contentType=value;}
    public long getSize(){return size;} public void setSize(long value){size=value;}
    public Instant getCreatedAt(){return createdAt;}
}
