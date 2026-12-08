package com.beetector.api.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "apiaries")
public class Apiaries {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "apiary_id")
    private Integer apiaryId;
    private Integer userId;
    private String apiaryName;
    private BigDecimal apiaryLat;
    private BigDecimal apiaryLon;
}
