package com.beetector.api.repositories;

import com.beetector.api.models.Readings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Date;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<Readings, Long> {

    Optional<Readings> findFirstByHiveIdOrderByReceivedAtDesc(int hiveId);

    List<Readings> findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(int hiveId, Date from, Date to);
    @Query("SELECT r FROM Readings r WHERE r.hiveId IN :hiveIds AND r.receivedAt = (SELECT MAX(r2.receivedAt) FROM Readings r2 WHERE r2.hiveId = r.hiveId)")
    List<Readings> findLatestForHives(@Param("hiveIds") List<Integer> hiveIds);

}
