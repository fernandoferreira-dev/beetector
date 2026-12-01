package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.dtos.request.ChangePasswordRequest;
import com.beetector.api.dtos.request.PatchUserRequest;
import com.beetector.api.dtos.request.UpdateUserRequest;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.services.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/users")
public class UserController implements ApiController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers();
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateUser(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateUserRequest request
    ) {
        UserResponse updated = userService.updateUser(authenticatedUserId(jwt), request);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/me")
    public ResponseEntity<UserResponse> patchUser(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PatchUserRequest request
    ) {
        UserResponse updated = userService.patchUser(authenticatedUserId(jwt), request);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/me/password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        userService.changePassword(authenticatedUserId(jwt), request);
        return ResponseEntity.noContent().build();
    }

    private int authenticatedUserId(Jwt jwt) {
        return Integer.parseInt(jwt.getSubject());
    }
}