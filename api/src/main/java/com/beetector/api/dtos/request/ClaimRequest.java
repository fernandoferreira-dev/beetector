package com.beetector.api.dtos.request;

import jakarta.validation.constraints.NotBlank;

/** Request containing the code used to claim an owned resource. */
public record ClaimRequest(
        @NotBlank String code
) {
}
