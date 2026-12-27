package com.beetector.api.repositories;

import com.beetector.api.models.BillingEmails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BillingEmailRepository extends JpaRepository<BillingEmails, Integer> {
    Page<BillingEmails> findByUserIdOrderByEmailIdDesc(Integer userId, Pageable pageable);
}
