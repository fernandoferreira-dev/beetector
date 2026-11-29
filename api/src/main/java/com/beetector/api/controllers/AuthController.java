package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.dtos.request.SignInRequest;
import com.beetector.api.dtos.request.SignUpRequest;
import com.beetector.api.dtos.response.AuthResponse;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.models.Users;
import com.beetector.api.services.TokenService;
import com.beetector.api.services.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController implements ApiController {

    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;
    private final UserService userService;

    public AuthController(AuthenticationManager authenticationManager,
                          TokenService tokenService,
                          UserService userService) {
        this.authenticationManager = authenticationManager;
        this.tokenService = tokenService;
        this.userService = userService;
    }

    @PostMapping("/sign-up")
    public ResponseEntity<UserResponse> signUp(@RequestBody @Valid SignUpRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(request));
    }

    @PostMapping("/sign-in")
    public ResponseEntity<AuthResponse> signIn(@RequestBody @Valid SignInRequest request){
        var credentials = new UsernamePasswordAuthenticationToken(
                request.userEmail().toLowerCase(), request.userPassword());
        var auth = authenticationManager.authenticate(credentials);
        var user = (Users) auth.getPrincipal();

        return ResponseEntity.ok(
                new AuthResponse(tokenService.generateToken(user), UserResponse.fromEntity(user)));
    }
}
