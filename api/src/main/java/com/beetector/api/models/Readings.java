package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Readings {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int readingId;
    private Integer uplinkId; // FIXME MAYBE REMOVABLE
    private int hiveId;
    private Date receivedAt;
    private double temperatureC;
    private double humidityPct;
    private int beeCount;
    private double audioLevelDb;
    private double audioFreqHz;
    private byte stateCode;
    private byte stateWorstCode;
    private int batteryMv;
    private int batteryPct;
}
