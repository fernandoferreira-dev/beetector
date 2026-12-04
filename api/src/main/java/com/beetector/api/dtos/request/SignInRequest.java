package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Validated email and password submitted to the sign-in endpoint.
 * @param userEmail account email address
 * @param userPassword account password
 */
public record SignInRequest(
        @Email @NotBlank String userEmail,
        @NotBlank @Size(min = 8) String userPassword
) {}
