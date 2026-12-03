package com.beetector.api.repositories;

import com.beetector.api.models.Events;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository< Events, Long> {}
