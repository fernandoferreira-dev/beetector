package com.beetector.api.repositories;

import com.beetector.api.models.Payments;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentRepository extends JpaRepository<Payments, Integer> {
    List<Payments> findByUserIdOrderByPaidAtDesc(Integer userId);
}
