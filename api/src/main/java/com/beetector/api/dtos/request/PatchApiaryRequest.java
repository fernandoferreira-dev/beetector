package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record PatchApiaryRequest(
    @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String name,
    BigDecimal latitude,
    BigDecimal longitude
) {
}
