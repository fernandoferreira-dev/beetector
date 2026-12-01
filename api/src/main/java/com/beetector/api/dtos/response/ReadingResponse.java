package com.beetector.api.dtos.response;

import com.beetector.api.models.Readings;

import java.util.Date;

public record ReadingResponse(
        Date receivedAt,
        double temperatureC,
        double humidityPct,
        int beeCount,
        double audioLevelDb,
        double audioFreqHz,
        byte stateCode,
        int batteryMv,
        int batteryPct
) {
    public static ReadingResponse fromEntity(Readings readings){
        return new ReadingResponse(
                readings.getReceivedAt(),
                readings.getTemperatureC(),
                readings.getHumidityPct(),
                readings.getBeeCount(),
                readings.getAudioLevelDb(),
                readings.getAudioFreqHz(),
                readings.getStateCode(),
                readings.getBatteryMv(),
                readings.getBatteryPct()
        );
    }
}
