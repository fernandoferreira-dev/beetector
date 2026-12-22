package com.beetector.api.models;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;


import java.util.Date;

/** Persistence entity for a monitored beehive and its ownership and location. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Hives {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int hiveId;
    @Column(name = "hive_claim_code")
    private String hiveClaimCode;
    private int paymentId;
    private Integer userId;
    private Integer apiaryId;
    private Integer gatewayId; 
    private String hiveName;
    private String hiveSerial;
    private String c6Id;
    private Double hiveLat;
    private Double hiveLon;
    @Column(name = "battery_percentage")
    private Integer batteryPercentage; 
    private Date hiveActivatedAt;
    private boolean favorite;
}
