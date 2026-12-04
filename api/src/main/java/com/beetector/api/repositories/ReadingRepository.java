package com.beetector.api.repositories;

import com.beetector.api.dtos.response.ReadingResponse;
import com.beetector.api.models.Readings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Collection;

public interface ReadingRepository extends JpaRepository<Readings, Long> {

    @Query("""
            select r from Readings r
            where r.hiveId in :hiveIds
            and r.receivedAt = (
                select max(r2.receivedAt)
                from Readings r2
                where r2.hiveId = r.hiveId
            )
            """)
    List<Readings> findLatestForHives(
            @Param("hiveIds") Collection<Integer> hiveIds);

    Optional<Readings> findFirstByHiveIdOrderByReceivedAtDesc(int hiveId);
}
