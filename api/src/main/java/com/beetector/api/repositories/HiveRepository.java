package com.beetector.api.repositories;

import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.models.Hives;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HiveRepository extends JpaRepository<Hives, Long> {

    List<HiveResponse> findByUserId(int userId);

    List<HiveResponse> findByUserIdAndFavoriteTrue(int userId);

    Optional<Hives> findByC6Id(String c6Id);

    List<Hives> findByUserIdAndApiaryIdIn(
        Integer userId,
        Collection<Integer> apiaryIds
    );

    Optional<Hives> findByHiveIdAndUserId(int hiveId, int userId); // FIXME procurar alternativa
}
