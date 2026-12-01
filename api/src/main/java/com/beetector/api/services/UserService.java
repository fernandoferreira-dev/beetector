package com.beetector.api.services;

import com.beetector.api.dtos.request.PatchUserRequest;
import com.beetector.api.dtos.request.ChangePasswordRequest;
import com.beetector.api.dtos.request.SignUpRequest;
import com.beetector.api.dtos.request.UpdateUserRequest;
import com.beetector.api.dtos.response.UserResponse;
import com.beetector.api.exceptions.EmailAlreadyExistsException;
import com.beetector.api.exceptions.InvalidCurrentPasswordException;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.UserRole;
import com.beetector.api.models.Users;
import com.beetector.api.repositories.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Locale;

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

    public UserResponse updateUser(int id, UpdateUserRequest request) {
        Users user = findUser(id);
        return saveProfile(user, request.userName(), request.userEmail());
    }

    public UserResponse patchUser(int id, PatchUserRequest request) {
        Users user = findUser(id);
        return saveProfile(user, request.userName(), request.userEmail());
    }

    public void changePassword(int id, ChangePasswordRequest request) {
        Users user = findUser(id);
        if (!passwordEncoder.matches(request.currentPassword(), user.getUserPassword())) {
            throw new InvalidCurrentPasswordException();
        }

        user.setUserPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public UserResponse createUser(SignUpRequest request) {
        String email = normalizeEmail(request.userEmail());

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

    private Users findUser(int id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(String.valueOf(id)));
    }

    private UserResponse saveProfile(Users user, String userName, String userEmail) {
        if (userName != null) {
            user.setUserName(userName.trim());
        }

        String normalizedEmail = null;
        if (userEmail != null) {
            normalizedEmail = normalizeEmail(userEmail);
            if (!normalizedEmail.equals(normalizeEmail(user.getUserEmail()))
                    && userRepository.existsByUserEmail(normalizedEmail)) {
                throw new EmailAlreadyExistsException(normalizedEmail);
            }
            user.setUserEmail(normalizedEmail);
        }

        try {
            return UserResponse.fromEntity(userRepository.save(user));
        } catch (DataIntegrityViolationException exception) {
            if (normalizedEmail != null && userRepository.existsByUserEmail(normalizedEmail)) {
                throw new EmailAlreadyExistsException(normalizedEmail);
            }
            throw exception;
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}