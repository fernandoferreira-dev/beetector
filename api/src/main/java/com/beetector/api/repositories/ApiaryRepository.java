package com.beetector.api.repositories;

import com.beetector.api.models.Apiaries;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApiaryRepository extends JpaRepository<Apiaries, Integer> {
    Page<Apiaries> findByUserIdOrderByApiaryNameAsc(Integer userId, Pageable pageable);
}
