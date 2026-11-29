package com.beetector.api.repositories;

import com.beetector.api.models.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Optional;

public interface UserRepository extends JpaRepository<Users, Long> {

    Boolean existsByUserId(int userId);

    Boolean existsByUserEmail(String userEmail);

    Optional<Users> findByUserEmail(String userEmail);
}
