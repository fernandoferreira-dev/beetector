package com.beetector.api.repositories;

import com.beetector.api.models.Addresses;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AddressRepository extends JpaRepository<Addresses, Integer> {
    Page<Addresses> findByUserIdOrderByAddressIdDesc(Integer userId, Pageable pageable);
}
