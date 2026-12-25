package com.beetector.api.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/** Persistence entity for an apiary and its ownership and claim code. */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "apiaries")
public class Apiaries {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer apiaryId;
    @Column(name = "apiary_claim_code")
    private String apiaryClaimCode;
    private Integer userId;
    private String apiaryName;
    private BigDecimal apiaryLat;
    private BigDecimal apiaryLon;
}