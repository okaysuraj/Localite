package com.localite.backend.model;
import jakarta.persistence.*;
@Entity @Table(name="event_invitations",uniqueConstraints=@UniqueConstraint(columnNames={"event_id","recipient_id"}))
public class EventInvitation {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional=false) @JoinColumn(name="event_id") private Event event;
    @ManyToOne(optional=false) @JoinColumn(name="recipient_id") private User recipient;
    private String status="PENDING";
    public Long getId(){return id;} public Event getEvent(){return event;} public void setEvent(Event value){event=value;}
    public User getRecipient(){return recipient;} public void setRecipient(User value){recipient=value;}
    public String getStatus(){return status;} public void setStatus(String value){status=value;}
}
