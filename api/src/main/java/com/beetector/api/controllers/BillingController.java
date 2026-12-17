package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.response.BillingAddressResponse;
import com.beetector.api.services.BillingService;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users/{userId}/billings")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class BillingController implements ApiController {

    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping
    public ResponseEntity<List<BillingAddressResponse>> getUserBillings(
        @PathVariable("userId") int userId,
        Pageable pageable
    ) {
        return PagedResponse.of(billingService.getUserBillings(userId, pageable));
    }
}
