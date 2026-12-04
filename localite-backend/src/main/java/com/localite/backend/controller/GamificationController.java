package com.localite.backend.controller;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/gamification")
public class GamificationController {
    @PostMapping("/award") public ResponseEntity<?> award(){
        return ResponseEntity.status(403).body(Map.of("message","XP is awarded automatically when hosting or checking in. It cannot be claimed by a client."));
    }
}
