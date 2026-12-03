package com.beetector.api.repositories;

import com.beetector.api.dtos.response.ReadingResponse;
import com.beetector.api.models.Readings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Date;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<Readings, Long> {

    List<ReadingResponse> findByHiveIdAndReceivedAtLessThanEqual(Long hiveId, Date receivedAt);

    Optional<Readings> findFirstByHiveIdOrderByReceivedAtDesc(int hiveId);
}
