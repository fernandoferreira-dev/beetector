package com.beetector.api.dtos.response;

import com.beetector.api.models.Apiaries;

import java.math.BigDecimal;
import java.util.List;

public record ApiaryResponse(
    int apiaryId,
    String apiaryName,
    BigDecimal apiaryLat,
    BigDecimal apiaryLon,
    List<HiveResponse> hives) {
    public static ApiaryResponse fromEntity(Apiaries apiaries, List<HiveResponse> hives) {
        return new ApiaryResponse(
            apiaries.getApiaryId(),
            apiaries.getApiaryName(),
            apiaries.getApiaryLat(),
            apiaries.getApiaryLon(),
            hives);
    }
    public record PatchApiaryRequest(
        String name,
        Double latitude,
        Double longitude
    ) {}
}
