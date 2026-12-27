package com.beetector.api.dtos.response;

import com.beetector.api.models.Inspections;

import java.time.LocalDateTime;

/** Full inspection, including the note. */
public record InspectionResponse(
    int inspectionId,
    int hiveId,
    int userId,
    LocalDateTime inspectedAt,
    Boolean hasQueen,
    Boolean invasionObserved,
    String note
) {
    public static InspectionResponse fromEntity(Inspections i) {
        return new InspectionResponse(
            i.getInspectionId(), i.getHiveId(), i.getUserId(),
            i.getInspectedAt(), i.getHasQueen(), i.getInvasionObserved(), i.getNote());
    }
}
