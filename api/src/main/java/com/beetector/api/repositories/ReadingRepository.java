package com.beetector.api.repositories;

import com.beetector.api.models.Readings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Date;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<Readings, Long> {

    Optional<Readings> findFirstByHiveIdOrderByReceivedAtDesc(int hiveId);
    Optional<Readings> findFirstByHiveIdAndBeehiveFallIsNotNullOrderByReceivedAtDesc(int hiveId);
    boolean existsByHiveIdAndReceivedAtAfterAndTemperatureLessThanEqual(int hiveId, Date after, double max);
    boolean existsByHiveIdAndReceivedAtAfterAndTemperatureGreaterThanEqual(int hiveId, Date after, double min);
    boolean existsByHiveIdAndReceivedAtAfterAndHumidityPctLessThanEqual(int hiveId, Date after, double max);
    boolean existsByHiveIdAndReceivedAtAfterAndHumidityPctGreaterThanEqual(int hiveId, Date after, double min);
    List<Readings> findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(int hiveId, Date from, Date to);
    List<Readings> findByHiveIdAndReceivedAtBetween(int hiveId, Date from, Date to);
}
