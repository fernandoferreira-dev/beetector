package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Validated replacement values for a user's editable profile fields.
 * @param userName replacement display name
 * @param userEmail replacement email address
 */
public record UpdateUserRequest(
        @NotBlank String userName,
        @NotBlank @Email String userEmail
) {
}
