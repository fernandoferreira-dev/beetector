package com.beetector.api.repositories;

import com.beetector.api.models.Inspections;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InspectionRepository extends JpaRepository<Inspections, Integer> {

    Page<Inspections> findByHiveIdOrderByInspectedAtDesc(int hiveId, Pageable pageable);

    Optional<Inspections> findByInspectionIdAndHiveId(int inspectionId, int hiveId);
}
