package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.request.ChangePasswordRequest;
import com.beetector.api.dtos.request.PatchUserRequest;
import com.beetector.api.dtos.request.UpdateUserRequest;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.services.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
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

    public UserController(UserService userService) {
        this.userService = userService;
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
}
