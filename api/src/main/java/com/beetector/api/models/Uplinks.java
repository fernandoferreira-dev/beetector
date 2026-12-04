package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/** Persistence entity for a received uplink and its gateway radio metadata. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Uplinks {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long uplinkId;
    private int gatewayId;
    private Date receivedAt;
    private Integer fCnt;
    private Integer gatewayBatteryMv;
    private Integer gatewayBatteryPct;
    private Integer rssi;
    private Double snr;
    private String ttnGatewayId;
}