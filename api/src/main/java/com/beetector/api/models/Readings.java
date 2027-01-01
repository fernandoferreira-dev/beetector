package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/** Persistence entity for one set of sensor measurements from a hive. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Readings {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long readingId;
    private Long uplinkId;
    private int hiveId;
    private Date receivedAt;
    private Double temperature;
    private Double humidityPct;
    private Integer beeCount;
    private Double audioLevelDb;
    private Integer audioFreqHz;
    private Integer stateCode;
    private Integer stateWorstCode;
    private Integer batteryMv;
    private Integer batteryPct;
    private Boolean beehiveFall;
}