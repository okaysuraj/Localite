package com.localite.backend.dto;

// Nullable fields distinguish an omitted setting from an explicit false value.
public record ProfileUpdate(
    String username, String bio, String neighborhood, String sportsInterests, String interests,
    Integer age, String gender, String profilePhotoUrl, String lookingFor, String availability,
    String instagramHandle, String twitterHandle, String linkedinHandle, String phoneNumber,
    Boolean publicProfile, Boolean liveActivity, Boolean preciseLocation, Boolean pushInvitations,
    Boolean pushMessages, Boolean pushLocation, Boolean safetyAlerts, String emailDigest
) {}
