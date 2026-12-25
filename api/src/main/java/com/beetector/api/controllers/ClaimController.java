package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.dtos.request.ClaimRequest;
import com.beetector.api.dtos.response.ClaimResponse;
import com.beetector.api.services.ClaimService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Controller for activating hive and apiary claim codes. */
@RestController
@RequestMapping("/users/{userId}/claims")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class ClaimController implements ApiController {
    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    /**
     * Claims a resource for the authenticated user.
     *
     * @param userId owner receiving the resource
     * @param request claim code
     * @return the activated resource
     */
    @PostMapping
    public ResponseEntity<ClaimResponse> redeemCode(
            @PathVariable("userId") int userId,
            @Valid @RequestBody ClaimRequest request
    ) {
        return ResponseEntity.ok(claimService.redeemCode(userId, request));
    }
}
