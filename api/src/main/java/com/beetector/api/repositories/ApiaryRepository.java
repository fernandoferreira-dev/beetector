package com.beetector.api.repositories;

import com.beetector.api.models.Apiaries;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApiaryRepository extends JpaRepository<Apiaries, Integer> {
    List<Apiaries> findByUserId(Integer userId);
}
