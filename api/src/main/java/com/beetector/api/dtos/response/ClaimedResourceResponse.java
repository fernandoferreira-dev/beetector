package com.beetector.api.dtos.response;

/** Public details of a resource claimed by a user. */
public record ClaimedResourceResponse(
        String type,
        int id,
        String name
) {
}
