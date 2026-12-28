package com.beetector.api.repositories;

import com.beetector.api.models.Readings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Date;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<Readings, Long> {

    Optional<Readings> findFirstByHiveIdOrderByReceivedAtDesc(int hiveId);

    Optional<Readings> findFirstByHiveIdAndReceivedAtBeforeOrderByReceivedAtDesc(int hiveId, Date receivedAt);

    List<Readings> findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(int hiveId, Date from, Date to);
}
