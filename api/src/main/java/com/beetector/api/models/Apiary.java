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
public class Apiary {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "apiary_id")
    private Integer apiaryId;

    @Column(name = "user_id", nullable = false)
    private Integer userId;

    @Column(name = "apiary_name", nullable = false, length = 100)
    private String apiaryName;

    @Column(name = "apiary_lat", precision = 9, scale = 6)
    private BigDecimal apiaryLat;

    @Column(name = "apiary_lon", precision = 9, scale = 6)
    private BigDecimal apiaryLon;
}
