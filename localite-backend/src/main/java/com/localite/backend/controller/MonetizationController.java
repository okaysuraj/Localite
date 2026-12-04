package com.localite.backend.controller;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/monetization")
public class MonetizationController {
    @PostMapping({"/buy-ticket/{eventId}", "/boost-profile", "/highlight-event/{eventId}"})
    public ResponseEntity<?> unavailable() {
        return ResponseEntity.status(503).body(Map.of("message","Paid features are not available yet. No payment has been taken."));
    }
}
