package com.beetector.api.repositories;

import com.beetector.api.models.Uplinks;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Date;

public interface UplinkRepository extends JpaRepository<Uplinks, Long> {
    boolean existsByGatewayIdAndReceivedAt(int gatewayId, Date receivedAt);
}
