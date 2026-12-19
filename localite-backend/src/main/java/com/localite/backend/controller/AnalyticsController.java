package com.localite.backend.controller;

import com.localite.backend.dto.AnalyticsResponse;
import com.localite.backend.model.Event;
import com.localite.backend.model.Review;
import com.localite.backend.model.User;
import com.localite.backend.repository.EventRepository;
import com.localite.backend.repository.ReviewRepository;
import com.localite.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@RestController
@RequestMapping("/api/users/me/analytics")
public class AnalyticsController {

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<AnalyticsResponse> getAnalytics(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).build();
        }

        String firebaseUid = authentication.getName();
        User currentUser = userRepository.findByFirebaseUid(firebaseUid)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Long hostId = currentUser.getId();

        List<Event> hostedEvents = eventRepository.findByHostId(hostId);
        List<Review> hostReviews = reviewRepository.findByHostId(hostId);
        Map<Long, List<Integer>> ratingsByEvent = new HashMap<>();
        for (Review review : hostReviews) {
            if (review.getEvent() != null && review.getEvent().getId() != null) {
                ratingsByEvent.computeIfAbsent(review.getEvent().getId(), ignored -> new ArrayList<>())
                        .add(review.getRating());
            }
        }

        AnalyticsResponse response = new AnalyticsResponse();
        response.setTotalEventsHosted(hostedEvents.size());

        int totalAttendees = 0;
        int upcomingCount = 0;
        List<Event> pastEvents = new ArrayList<>();
        Map<YearMonth, Integer> attendeesByMonth = new TreeMap<>();

        LocalDateTime now = LocalDateTime.now();
        DateTimeFormatter monthFormatter = DateTimeFormatter.ofPattern("MMM yyyy");
        DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("MMM dd, yyyy");

        for (Event event : hostedEvents) {
            int attendees = event.getAttendees();
            totalAttendees += attendees;
            if (event.getDate() == null) continue;

            if (event.getDate().isAfter(now)) {
                upcomingCount++;
            } else {
                pastEvents.add(event);
            }

            YearMonth monthKey = YearMonth.from(event.getDate());
            attendeesByMonth.put(monthKey, attendeesByMonth.getOrDefault(monthKey, 0) + attendees);
        }

        pastEvents.sort(Comparator.comparing(Event::getDate).reversed());
        List<AnalyticsResponse.EventPerformance> recentEvents = new ArrayList<>();
        for (Event event : pastEvents) {
            List<Integer> scores = ratingsByEvent.getOrDefault(event.getId(), List.of());
            double avg = scores.isEmpty() ? 0.0 : scores.stream().mapToInt(Integer::intValue).average().orElse(0.0);
            recentEvents.add(new AnalyticsResponse.EventPerformance(
                event.getTitle(),
                event.getDate().format(dateFormatter),
                event.getAttendees(),
                Math.round(avg * 10.0) / 10.0
            ));
        }

        List<AnalyticsResponse.ChartData> chartData = new ArrayList<>();
        for (Map.Entry<YearMonth, Integer> entry : attendeesByMonth.entrySet()) {
            chartData.add(new AnalyticsResponse.ChartData(entry.getKey().format(monthFormatter), entry.getValue()));
        }

        response.setTotalAttendees(totalAttendees);
        response.setUpcomingEventsCount(upcomingCount);
        response.setAverageRating(currentUser.getAverageRating());
        response.setRecentEvents(recentEvents);
        response.setPerformanceData(chartData);

        return ResponseEntity.ok(response);
    }
}
