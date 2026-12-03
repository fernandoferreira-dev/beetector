package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;

/**
 * Request containing optional fields for a partial user profile update.
 * @param userName optional replacement display name
 * @param userEmail optional replacement email address
 */
public record PatchUserRequest(
        @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String userName,
        @Email @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String userEmail
) {
}
