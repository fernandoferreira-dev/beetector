package com.beetector.api.repositories;


import com.beetector.api.models.Gateways;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GatewayRepository extends JpaRepository<Gateways, Integer> {
    Optional<Gateways> findByDevEui(String devEui);
}