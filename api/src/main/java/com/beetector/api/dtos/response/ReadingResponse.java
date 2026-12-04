package com.beetector.api.dtos.response;

import com.beetector.api.models.Readings;

import java.util.Date;

/**
 * Sensor measurements and status values exposed for a hive reading.
 * @param receivedAt reading receipt time
 * @param temperatureC measured temperature in degrees Celsius
 * @param humidityPct measured relative humidity percentage
 * @param beeCount reported cumulative bee count
 * @param beeDelta change in bee count since the previous reading
 * @param audioLevelDb measured audio level in dBFS
 * @param audioFreqHz reported audio frequency in hertz
 * @param stateCode latest hive state code
 * @param batteryMv hive battery voltage in millivolts
 * @param batteryPct hive battery charge percentage
 */
public record ReadingResponse(
        Date receivedAt,
        Double temperatureC,
        Double humidityPct,
        Integer beeCount,
        Integer beeDelta,
        Double audioLevelDb,
        Integer audioFreqHz,
        Integer stateCode,
        Integer batteryMv,
        Integer batteryPct
) {
    /**
     * Creates a response containing the exposed fields of a persisted reading.
     * @param readings persisted reading entity
     * @return public reading response fields
     */
    public static ReadingResponse fromEntity(Readings readings){
        return new ReadingResponse(
                readings.getReceivedAt(),
                readings.getTemperatureC(),
                readings.getHumidityPct(),
                readings.getBeeCount(),
                readings.getBeeDelta(),
                readings.getAudioLevelDb(),
                readings.getAudioFreqHz(),
                readings.getStateCode(),
                readings.getBatteryMv(),
                readings.getBatteryPct()
        );
    }
}
