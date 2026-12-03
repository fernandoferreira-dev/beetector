package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

/** Persistence entity for a registered LoRa gateway and its latest telemetry. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Gateways {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int gatewayId;
    private String devEui;
    private String ttnDeviceId;
    private Integer userId;
    private Integer batteryMv;
    private Integer batteryPct;
    private Date lastSeenAt;
    private Date gatewayCreatedAt;
}