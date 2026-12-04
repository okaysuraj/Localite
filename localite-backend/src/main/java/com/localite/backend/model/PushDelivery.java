package com.localite.backend.model;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
@Table(name="push_deliveries",indexes=@Index(name="push_delivery_ready",columnList="status,next_attempt"))
public class PushDelivery {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional=false) private Notification notification;
    @ManyToOne(optional=false) private DeviceInstallation device;
    private String route;
    private Long targetId;
    private String status="PENDING";
    private int attempts=0;
    @Column(name="next_attempt") private Instant nextAttempt=Instant.now();
    public Long getId(){return id;} public Notification getNotification(){return notification;}
    public void setNotification(Notification value){notification=value;}
    public DeviceInstallation getDevice(){return device;} public void setDevice(DeviceInstallation value){device=value;}
    public String getRoute(){return route;} public void setRoute(String value){route=value;}
    public Long getTargetId(){return targetId;} public void setTargetId(Long value){targetId=value;}
    public String getStatus(){return status;} public void setStatus(String value){status=value;}
    public int getAttempts(){return attempts;} public void setAttempts(int value){attempts=value;}
    public Instant getNextAttempt(){return nextAttempt;} public void setNextAttempt(Instant value){nextAttempt=value;}
}
