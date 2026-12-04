package com.beetector.api.repositories;

import com.beetector.api.models.Apiary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApiaryRepository extends JpaRepository<Apiary, Integer> {
    List<Apiary> findByUserIdOrderByApiaryNameAsc(Integer userId);
}
