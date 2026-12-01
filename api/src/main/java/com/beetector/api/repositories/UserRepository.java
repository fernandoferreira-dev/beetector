package com.beetector.api.repositories;

import com.beetector.api.models.Users;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<Users, Integer> {

    Boolean existsByUserId(int userId);
    Boolean existsByUserEmail(String userEmail);
    Optional<Users> findByUserEmail(String userEmail);
}
