package com.beetector.api.dtos.response;

import com.beetector.api.models.Apiary;

import java.math.BigDecimal;
import java.util.List;

public record ApiaryResponse(
        int apiaryId,
        String apiaryName,
        BigDecimal apiaryLat,
        BigDecimal apiaryLon,
        List<ApiaryHiveResponse> hives) {
    public static ApiaryResponse fromEntity(
            Apiary apiary,
            List<ApiaryHiveResponse> hives) {
        return new ApiaryResponse(
                apiary.getApiaryId(),
                apiary.getApiaryName(),
                apiary.getApiaryLat(),
                apiary.getApiaryLon(),
                hives);
    }
}