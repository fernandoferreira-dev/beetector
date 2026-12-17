package com.beetector.api.dtos.response;

import com.beetector.api.models.Readings;

import java.util.Date;

/**
 * Sensor measurements and status values exposed for a hive reading.
 * @param receivedAt reading receipt time
 * @param temperature measured temperature in degrees Celsius
 * @param humidityPct measured relative humidity percentage
 * @param beeCount reported passage counter
 * @param beeBalance estimated net bee balance
 * @param audioLevelDb measured audio level in dBFS
 * @param audioFreqHz reported audio frequency in hertz
 * @param stateCode latest hive state code
 * @param batteryMv hive battery voltage in millivolts
 * @param batteryPct hive battery charge percentage
 */
public record ReadingResponse(
    Date receivedAt,
    Double temperature,
    Double humidityPct,
    Integer beeCount,
    int beeBalance,
    Double audioLevelDb,
    Integer audioFreqHz,
    Integer stateCode,
    Integer batteryMv,
    Integer batteryPct
) {
    public static ReadingResponse fromEntity(Readings readings, int beeBalance) {
        return new ReadingResponse(
            readings.getReceivedAt(),
            readings.getTemperature(),
            readings.getHumidityPct(),
            readings.getBeeCount(),
            beeBalance,
            readings.getAudioLevelDb(),
            readings.getAudioFreqHz(),
            readings.getStateCode(),
            readings.getBatteryMv(),
            readings.getBatteryPct()
        );
    }
}
