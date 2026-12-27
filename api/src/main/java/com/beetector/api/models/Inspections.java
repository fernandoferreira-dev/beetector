package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** Persistence entity for a manual hive inspection made by a user. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
public class Inspections {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer inspectionId;
    private int hiveId;
    private int userId;
    private LocalDateTime inspectedAt;
    private Boolean hasQueen;
    private Boolean invasionObserved;
    private String note;
}
