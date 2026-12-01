package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;

public record PatchUserRequest(
        @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String userName,
        @Email @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String userEmail
) {
}
