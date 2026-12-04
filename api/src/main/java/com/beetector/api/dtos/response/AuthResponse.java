package com.beetector.api.dtos.response;

/**
 * Authentication result containing the access token and public user profile.
 * @param token signed JWT access token
 * @param user authenticated user's public profile
 */
public record AuthResponse(String token, UserResponse user) {}
