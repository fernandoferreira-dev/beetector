package com.beetector.api.config;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;

import java.util.List;

/** Builds list responses for paged queries, exposing the total in {@code X-Total-Count}. */
public final class PagedResponse {

    public static final String TOTAL_COUNT_HEADER = "X-Total-Count";

    private PagedResponse() {}

    /**
     * Wraps the page content in a 200 response with the total number of elements in a header.
     * @param page page returned by a service
     * @return the page content plus the {@code X-Total-Count} header
     */
    public static <T> ResponseEntity<List<T>> of(Page<T> page) {
        return ResponseEntity.ok()
            .header(TOTAL_COUNT_HEADER, String.valueOf(page.getTotalElements()))
            .body(page.getContent());
    }
}
