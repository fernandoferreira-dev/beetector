package com.beetector.api.dtos.response;

import com.beetector.api.models.Users;

import java.util.Date;

/**
 * Public account profile returned by user and authentication endpoints.
 * @param userId account identifier
 * @param userName display name
 * @param userEmail account email address
 * @param userCreatedAt account creation time
 */
public record UserResponse(
        int userId,
        String userName,
        String userEmail,
        Date userCreatedAt
) {
    /**
     * Maps a user entity to a response without including its password.
     * @param users persisted user entity
     * @return public profile fields for the user
     */
    public static UserResponse fromEntity(Users users){
        return new UserResponse(
                users.getUserId(),
                users.getUserName(),
                users.getUserEmail(),
                users.getUserCreatedAt()
        );
    }
}