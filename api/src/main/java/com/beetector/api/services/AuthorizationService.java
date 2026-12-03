package com.beetector.api.services;

import com.beetector.api.repositories.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/** Loads persisted users for Spring Security authentication. */
@Service
public class AuthorizationService implements UserDetailsService {

    final
    UserRepository userRepository;

    public AuthorizationService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    /**
     * Looks up a user by email or reports that authentication identity as unknown.
     * @param userEmail email used as the authentication identity
     * @return the matching user's Spring Security details
     * @throws UsernameNotFoundException if no user has the supplied email
     */
    @Override
    public UserDetails loadUserByUsername(String userEmail) throws UsernameNotFoundException {
        return userRepository.findByUserEmail(userEmail)
                .orElseThrow(() -> new UsernameNotFoundException(userEmail));
    }
}
