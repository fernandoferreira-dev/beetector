package com.beetector.api.dtos.response;

import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;

/**
 * Public hive details returned by user hive endpoints.
 * @param hiveId hive identifier
 * @param hiveName display name
 * @param hiveLat latitude of the hive
 * @param hiveLon longitude of the hive
 * @param batteryPercentage latest known hive battery percentage
 * @param favorite whether the user marked this hive as a favourite
 * @param latestReading latest sensor reading for the hive
 */
public record HiveResponse(
        int hiveId,
        String hiveName,
        Double hiveLat,
        Double hiveLon,
        Integer batteryPercentage,
        boolean favorite,
        ReadingResponse latestReading
) {
    /**
     * Creates a response containing the public fields of a persisted hive.
     * @param hives persisted hive entity
     * @return public hive response fields
     */
    public static HiveResponse fromEntity(Hives hives){
        return fromEntities(hives, null);
    }

    public static HiveResponse fromEntities(Hives hives, Readings readings){
        Integer battery = (readings != null && readings.getBatteryPct() != null)
            ? readings.getBatteryPct()
            : hives.getBatteryPercentage();
        return new HiveResponse(
                hives.getHiveId(),
                hives.getHiveName(),
                hives.getHiveLat(),
                hives.getHiveLon(),
                battery,
                hives.isFavorite(),
                readings == null ? null : ReadingResponse.fromEntity(readings, 0)
        );
    }
}
