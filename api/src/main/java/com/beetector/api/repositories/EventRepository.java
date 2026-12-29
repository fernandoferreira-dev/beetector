package com.beetector.api.repositories;

import com.beetector.api.models.EventType;
import com.beetector.api.models.Events;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Events, Long> {

    Page<Events> findByHiveIdOrderByStartedAtDesc(int hiveId, Pageable pageable);

    Page<Events> findByHiveIdAndReadAtIsNullOrderByStartedAtDesc(int hiveId, Pageable pageable);

    Optional<Events> findByEventIdAndHiveId(Long eventId, int hiveId);

    long countByHiveIdAndReadAtIsNull(int hiveId);

    long countByHive_UserIdAndReadAtIsNull(int userId);

    Optional<Events> findFirstByHiveIdAndEventTypeInOrderByStartedAtDesc(int hiveId, Collection<EventType> types);
}
