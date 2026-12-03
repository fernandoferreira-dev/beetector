package com.beetector.api.services;

import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/** Provides user-scoped hive queries. */
@Service
public class HiveService {

    private final HiveRepository hiveRepository;
    private final UserRepository userRepository;

    public HiveService(HiveRepository hiveRepository, UserRepository userRepository) {
        this.hiveRepository = hiveRepository;
        this.userRepository = userRepository;
    }

    /**
     * Returns all hives belonging to an existing user.
     * @param userId identifier of the user
     * @return response records for the user's hives
     * @throws UserNotFoundException if the user does not exist
     */
    public List<HiveResponse> getUserHives (Integer userId) {

        if (!userRepository.existsByUserId(userId)){
            throw  new UserNotFoundException(String.valueOf(userId));
        }

        return hiveRepository.findByUserId(userId);
    }

    /**
     * Returns a user's favourite hives, or throws if the user does not exist.
     * @param userId identifier of the user
     * @return response records for the user's favourite hives
     * @throws UserNotFoundException if the user does not exist
     */
    public List<HiveResponse> getUserFavoritedHives (Integer userId) {
        if (!userRepository.existsByUserId(userId)){
            throw  new UserNotFoundException(String.valueOf(userId));
        }

        return hiveRepository.findByUserIdAndFavoriteTrue(userId);
    }
}
