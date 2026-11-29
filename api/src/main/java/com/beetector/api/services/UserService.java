package com.beetector.api.services;

import com.beetector.api.dtos.request.SignUpRequest;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.exceptions.EmailAlreadyExistsException;
import com.beetector.api.models.UserRole;
import com.beetector.api.models.Users;
import com.beetector.api.repositories.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserResponse::fromEntity)
                .toList();
    }

    public UserResponse createUser(SignUpRequest request) {
        String email = request.userEmail().toLowerCase();

        if (userRepository.existsByUserEmail(email)) {
            throw new EmailAlreadyExistsException(email);
        }

        Users user = new Users();
        user.setUserEmail(email);
        user.setUserName(request.userName());
        user.setUserPassword(passwordEncoder.encode(request.userPassword()));
        user.setUserCreatedAt(new Date());
        user.setUserRole(UserRole.USER);

        try {
            return UserResponse.fromEntity(userRepository.save(user));
        } catch (DataIntegrityViolationException e) { // dois registos em simultâneo
            throw new EmailAlreadyExistsException(email);
        }
    }
}