package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;
import jakarta.persistence.Column;

import java.math.BigDecimal;
import java.util.Date;

/** Persistence entity for a hive event (used as a user notification). */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Events {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long eventId;

    @Column(name = "hive_id")
    private int hiveId;

    /** Read-only view of the hive, used by derived queries; write through {@code hiveId}. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "hive_id", insertable = false, updatable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Hives hive;

    @Enumerated(EnumType.STRING)
    private EventType eventType;
    private int stateCode;
    private Integer previousState;
    private Date startedAt;
    private Date notifiedAt;
    /** Time the user marked the event as read; null while it is unread. */
    private Date readAt;
    private BigDecimal observedValue;
    private BigDecimal referenceValue;
    private BigDecimal thresholdValue;
    private BigDecimal changePercent;
}
