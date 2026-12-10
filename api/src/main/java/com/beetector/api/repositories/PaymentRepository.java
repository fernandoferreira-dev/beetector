package com.beetector.api.repositories;

import com.beetector.api.models.Payments;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payments, Integer> {
    Page<Payments> findByUserIdOrderByPaidAtDesc(Integer userId, Pageable pageable);
}
