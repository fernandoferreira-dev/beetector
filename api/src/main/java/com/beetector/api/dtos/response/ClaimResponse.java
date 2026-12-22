package com.beetector.api.dtos.response;

import java.util.List;

/** Result returned after successfully claiming one resource. */
public record ClaimResponse(
        String message,
        List<ClaimedResourceResponse> resources
) {
}
