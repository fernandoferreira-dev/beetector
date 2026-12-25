package com.beetector.api.repositories;

import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.models.Hives;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HiveRepository extends JpaRepository<Hives, Long> {

    Page<HiveResponse> findByUserIdOrderByHiveIdAsc(int userId, Pageable pageable);

    Page<HiveResponse> findByUserIdAndFavoriteTrueOrderByHiveIdAsc(int userId, Pageable pageable);

    Optional<Hives> findByC6Id(String c6Id);
    Optional<Hives> findByHiveClaimCodeIgnoreCase(String hiveClaimCode);

    List<Hives> findByUserIdAndApiaryIdIn(
        Integer userId,
        Collection<Integer> apiaryIds
    );

    boolean existsByHiveIdAndUserId(int hiveId, int userId);
}
