package com.localite.backend.model;
import jakarta.persistence.*;
@Entity @Table(name="safety_contacts",uniqueConstraints=@UniqueConstraint(columnNames={"owner_id","member_id"}))
public class SafetyContact {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional=false) @JoinColumn(name="owner_id") private User owner;
    @ManyToOne(optional=false) @JoinColumn(name="member_id") private User member;
    public Long getId(){return id;} public User getOwner(){return owner;} public void setOwner(User value){owner=value;}
    public User getMember(){return member;} public void setMember(User value){member=value;}
}
