package com.localite.backend.controller;
import com.localite.backend.model.*;
import com.localite.backend.repository.*;
import com.localite.backend.service.AccessService;
import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ReportController {
    private final ReportRepository reports;private final UserRepository users;private final EventRepository events;private final AccessService access;
    public ReportController(ReportRepository reports,UserRepository users,EventRepository events,AccessService access){
        this.reports=reports;this.users=users;this.events=events;this.access=access;
    }
    public record ReportInput(String targetType,Long targetId,String reason,String details){}
    @PostMapping({"/reports","/safety/report"})
    public Map<String,Object> submit(@RequestBody ReportInput input,Principal principal){
        User actor=access.actor(principal);
        if(input.targetId()==null || input.reason()==null || input.reason().isBlank() || input.reason().length()>120
            || input.details()!=null && input.details().length()>255)throw new IllegalArgumentException("Choose a reason and provide details up to 255 characters.");
        if("USER".equals(input.targetType())) {
            if(!users.existsById(input.targetId()) || actor.getId().equals(input.targetId()))throw new IllegalArgumentException("Invalid reported member.");
        } else if("EVENT".equals(input.targetType())) {
            if(!events.existsById(input.targetId()))throw new IllegalArgumentException("Event not found.");
        } else throw new IllegalArgumentException("Invalid report type.");
        Report report=reports.save(new Report(actor,input.targetType(),input.targetId(),input.reason(),input.details()));
        return Map.of("id",report.getId(),"message","Report saved for review.");
    }
    @GetMapping("/reports")
    public List<Report> history(Principal principal){return reports.findByReporterId(access.actor(principal).getId()).stream().limit(100).toList();}
}
