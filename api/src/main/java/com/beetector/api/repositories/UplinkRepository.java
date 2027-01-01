package com.beetector.api.repositories;

import com.beetector.api.models.Uplinks;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Date;
import java.util.List;

public interface UplinkRepository extends JpaRepository<Uplinks, Long> {
    boolean existsByGatewayIdAndReceivedAt(int gatewayId, Date receivedAt);

    List<Uplinks> findByUplinkIdInAndReceivedAtBetweenOrderByReceivedAtAsc(
        Collection<Long> uplinkIds,
        Date from,
        Date to
    );
}
