package com.beetector.api.services;

import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.Hives;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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
    public Page<HiveResponse> getUserHives (Integer userId, Pageable pageable) {

        if (!userRepository.existsByUserId(userId)){
            throw  new UserNotFoundException(String.valueOf(userId));
        }

        return hiveRepository.findByUserIdOrderByHiveIdAsc(userId, pageable);
    }

    /**
     * Returns a user's favourite hives, or throws if the user does not exist.
     * @param userId identifier of the user
     * @return response records for the user's favourite hives
     * @throws UserNotFoundException if the user does not exist
     */
    public Page<HiveResponse> getUserFavoritedHives (Integer userId, Pageable pageable) {
        if (!userRepository.existsByUserId(userId)){
            throw  new UserNotFoundException(String.valueOf(userId));
        }

        return hiveRepository.findByUserIdAndFavoriteTrueOrderByHiveIdAsc(userId, pageable);
    }

    /**
     * Sets whether a hive owned by the user is a favourite.
     * @throws ResponseStatusException if the hive is not owned by the user
     */
    public HiveResponse setHiveFavorite(int userId, int hiveId, boolean favorite) {
        //procurar a colmeia
        Hives hive = hiveRepository.findByHiveIdAndUserId(hiveId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada"));
        //mudar a flag do facvorite
        hive.setFavorite(favorite);
        //retornar a resposta
        return HiveResponse.fromEntity(hiveRepository.save(hive));
    }
    
    /**
     * Sets whether a hive owned by the user is a favourite.
     * @throws ResponseStatusException if the hive is not owned by the user
     */
    public HiveResponse setHiveFavorite(int userId, int hiveId, boolean favorite) {
        //procurar a colmeia
        Hives hive = hiveRepository.findByHiveIdAndUserId(hiveId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada"));
        //mudar a flag do facvorite
        hive.setFavorite(favorite);
        //retornar a resposta
        return HiveResponse.fromEntity(hiveRepository.save(hive));
    }
}