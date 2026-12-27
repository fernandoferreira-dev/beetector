package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.request.ChangePasswordRequest;
import com.beetector.api.dtos.request.CreateAddressRequest;
import com.beetector.api.dtos.request.CreateBillingEmailRequest;
import com.beetector.api.dtos.request.PatchUserRequest;
import com.beetector.api.dtos.request.UpdateUserRequest;
import com.beetector.api.dtos.response.AddressResponse;
import com.beetector.api.dtos.response.BillingEmailResponse;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.models.AddressType;
import com.beetector.api.services.AddressService;
import com.beetector.api.services.BillingService;
import com.beetector.api.services.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController implements ApiController {

    private static final String OWNER_OR_ADMIN =
        "hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)";

    private final UserService userService;
    private final BillingService billingService;
    private final AddressService addressService;

    public UserController(UserService userService, BillingService billingService, AddressService addressService) {
        this.userService = userService;
        this.billingService = billingService;
        this.addressService = addressService;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers(Pageable pageable) {
        return PagedResponse.of(userService.getAllUsers(pageable));
    }

    @PutMapping("/{userId}")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<UserResponse> updateUser(
        @PathVariable("userId") int userId,
        @Valid @RequestBody UpdateUserRequest request
    ) {
        return ResponseEntity.ok(userService.updateUser(userId, request));
    }

    @PatchMapping("/{userId}")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<UserResponse> patchUser(
        @PathVariable("userId") int userId,
        @Valid @RequestBody PatchUserRequest request
    ) {
        return ResponseEntity.ok(userService.patchUser(userId, request));
    }

    @PatchMapping("/{userId}/password")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<Void> changePassword(
        @PathVariable("userId") int userId,
        @Valid @RequestBody ChangePasswordRequest request
    ) {
        userService.changePassword(userId, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{userId}/billings")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<List<BillingEmailResponse>> getUserBillings(
        @PathVariable("userId") int userId,
        Pageable pageable
    ) {
        return PagedResponse.of(billingService.getUserBillings(userId, pageable));
    }

    @PostMapping("/{userId}/billings")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<BillingEmailResponse> createBillingEmail(
        @PathVariable("userId") int userId,
        @Valid @RequestBody CreateBillingEmailRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(billingService.createBillingEmail(userId, request.email()));
    }

    @DeleteMapping("/{userId}/billings/{id}")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<Void> deleteBillingEmail(
        @PathVariable("userId") int userId,
        @PathVariable("id") int id
    ) {
        billingService.deleteBillingEmail(userId, id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{userId}/addresses")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<List<AddressResponse>> getAddresses(
        @PathVariable("userId") int userId,
        @RequestParam AddressType type
    ) {
        return ResponseEntity.ok(addressService.getAddresses(userId, type));
    }

    @PostMapping("/{userId}/addresses")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<AddressResponse> createAddress(
        @PathVariable("userId") int userId,
        @Valid @RequestBody CreateAddressRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(addressService.createAddress(userId, request));
    }

    @DeleteMapping("/{userId}/addresses/{id}")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<Void> deleteAddress(
        @PathVariable("userId") int userId,
        @PathVariable("id") int id
    ) {
        addressService.deleteAddress(userId, id);
        return ResponseEntity.noContent().build();
    }
}
