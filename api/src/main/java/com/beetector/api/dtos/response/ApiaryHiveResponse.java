package com.beetector.api.dtos.response;

import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;

public record ApiaryHiveResponse(
        int hiveId,
        String hiveName,
        Double hiveLat,
        Double hiveLon,
        Integer batteryPercentage,
        boolean favorite,
        ReadingResponse latestReading
) {
    public static ApiaryHiveResponse fromEntities(
            Hives hive,
            Readings reading
    ) {
        ReadingResponse latestReading = reading == null
                ? null
                : ReadingResponse.fromEntity(reading);

        return new ApiaryHiveResponse(
                hive.getHiveId(),
                hive.getHiveName(),
                hive.getHiveLat(),
                hive.getHiveLon(),
                hive.getBatteryPercentage(),
                hive.isFavorite(),
                latestReading
        );
    }
}