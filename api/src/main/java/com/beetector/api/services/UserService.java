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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Locale;

/** Implements user creation, profile updates, and password changes. */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /** @return public profiles for all users, without password data */
    public Page<UserResponse> getAllUsers(Pageable pageable) {
        Pageable page = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("userId"));
        return userRepository.findAll(page).map(UserResponse::fromEntity);
    }

    /**
     * Updates the supplied profile fields and returns the persisted profile.
     * @param id identifier of the account to update
     * @param request replacement profile values
     * @return the updated public profile
     */
    public UserResponse updateUser(int id, UpdateUserRequest request) {
        Users user = findUser(id);
        return saveProfile(user, request.userName(), request.userEmail());
    }

    /**
     * Applies the supplied profile fields and returns the persisted profile.
     * @param id identifier of the account to update
     * @param request optional profile values to apply
     * @return the updated public profile
     */
    public UserResponse patchUser(int id, PatchUserRequest request) {
        Users user = findUser(id);
        return saveProfile(user, request.userName(), request.userEmail());
    }

    /**
     * Verifies the current password before storing the encoded replacement.
     * @param id identifier of the account to update
     * @param request current and replacement passwords
     * @throws InvalidCurrentPasswordException if the supplied current password is incorrect
     */
    public void changePassword(int id, ChangePasswordRequest request) {
        Users user = findUser(id);
        if (!passwordEncoder.matches(request.currentPassword(), user.getUserPassword())) {
            throw new InvalidCurrentPasswordException();
        }

        user.setUserPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    /**
     * Creates a standard user after normalizing and checking the email address.
     * @param request validated account registration details
     * @return the created public profile
     * @throws EmailAlreadyExistsException if the email address is already registered
     */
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
