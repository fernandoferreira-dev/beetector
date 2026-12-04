package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Date;

/**
 * Validated user details submitted to the account registration endpoint.
 * @param userName display name for the new account
 * @param userEmail email address used to sign in
 * @param userPassword raw password; validated to the supported length range
 * @param userCreatedAt optional caller-supplied creation time; the service sets its own value
 */
public record SignUpRequest(
        @NotBlank String userName,
        @Email @NotBlank String userEmail,
        @NotBlank @Size(min = 8, max = 72) String userPassword,
        Date userCreatedAt
) {}
