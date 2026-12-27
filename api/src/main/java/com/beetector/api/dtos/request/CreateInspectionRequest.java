package com.beetector.api.dtos.request;

import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * Data of a new hive inspection.
 * @param inspectedAt local date and time of the inspection, defaults to now
 * @param hasQueen whether the queen was seen, null if unknown
 * @param invasionObserved whether an invasion was seen, null if unknown
 * @param note optional free text
 */
public record CreateInspectionRequest(
    LocalDateTime inspectedAt,
    Boolean hasQueen,
    Boolean invasionObserved,
    @Size(max = 5000) String note
) {
}
