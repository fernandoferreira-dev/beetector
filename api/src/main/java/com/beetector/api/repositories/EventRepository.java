package com.beetector.api.repositories;

import com.beetector.api.models.Events;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventRepository extends JpaRepository<Events, Long> {
    List<Events> findByHiveIdOrderByStartedAtDesc(int hiveId);
}
