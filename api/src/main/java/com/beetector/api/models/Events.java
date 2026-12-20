package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Date;

/** Persistence entity for a hive state transition event. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Events {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long eventId;
    private int hiveId;
    private int stateCode;
    private Integer previousState;
    private Date startedAt;
    private Date notifiedAt;
    private BigDecimal observedValue;
    private BigDecimal referenceValue;
    private BigDecimal thresholdValue;
    private BigDecimal changePercent;
}