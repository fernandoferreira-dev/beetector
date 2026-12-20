package com.beetector.api.repositories;

import com.beetector.api.models.Events;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface EventRepository extends JpaRepository<Events, Long> {

    Page<Events> findByHiveIdOrderByStartedAtDesc(int hiveId, Pageable pageable);

    Page<Events> findByHiveIdAndReadAtIsNullOrderByStartedAtDesc(int hiveId, Pageable pageable);

    Optional<Events> findByEventIdAndHiveId(Long eventId, int hiveId);

    long countByHiveIdAndReadAtIsNull(int hiveId);

    @Query("select count(e) from Events e join Hives h on h.hiveId = e.hiveId "
        + "where h.userId = :userId and e.readAt is null")
    long countUnreadByUserId(@Param("userId") int userId);
}
