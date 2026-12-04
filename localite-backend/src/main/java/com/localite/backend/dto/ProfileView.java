package com.localite.backend.dto;

import com.localite.backend.model.User;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ProfileView {
    private ProfileView() {}
    public static Map<String, Object> publicProfile(User user) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", user.getId()); view.put("username", user.getUsername());
        view.put("profilePhotoUrl", user.getProfilePhotoUrl()); view.put("bio", (user.isPublicProfile()?user.getBio():null));
        view.put("neighborhood", (user.isPublicProfile()?user.getNeighborhood():null)); view.put("sportsInterests", (user.isPublicProfile()?user.getSportsInterests():null));
        view.put("interests", (user.isPublicProfile()?user.getInterests():null)); view.put("lookingFor", (user.isPublicProfile()?user.getLookingFor():null));
        view.put("availability", (user.isPublicProfile()?user.getAvailability():null)); view.put("trustScore", user.getTrustScore());
        view.put("eventsHosted", user.getEventsHosted()); view.put("eventsAttended", user.getEventsAttended());
        view.put("averageRating", user.getAverageRating()); view.put("reviewCount", user.getReviewCount());
        view.put("verified", user.isVerified()); view.put("instagramHandle", (user.isPublicProfile()?user.getInstagramHandle():null));
        view.put("twitterHandle", (user.isPublicProfile()?user.getTwitterHandle():null)); view.put("linkedinHandle", (user.isPublicProfile()?user.getLinkedinHandle():null));
        return view;
    }
}
