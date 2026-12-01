package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Date;

public record SignUpRequest(
        @NotBlank String userName,
        @Email @NotBlank String userEmail,
        @NotBlank @Size(min = 8, max = 72) String userPassword,
        Date userCreatedAt
) {}
