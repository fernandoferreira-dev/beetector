package com.beetector.api.services;

import com.beetector.api.dtos.response.ApiaryResponse;
import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.repositories.ApiaryRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.UserRepository;
import com.beetector.api.models.Apiaries;
import com.beetector.api.models.Hives;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
@Service
public class ApiaryService {
    private final ApiaryRepository apiaryRepository;
    private final UserRepository userRepository;
    private final HiveRepository hiveRepository;

    public ApiaryService(ApiaryRepository apiaryRepository,
                         UserRepository userRepository,
                         HiveRepository hiveRepository) {
        this.apiaryRepository = apiaryRepository;
        this.userRepository = userRepository;
        this.hiveRepository = hiveRepository;
    }

    public List<ApiaryResponse> getUserApiaries(Integer userId) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        List<Apiaries> apiaries = apiaryRepository.findByUserId(userId);
        if (apiaries.isEmpty()) {
            return List.of();
        }

        List<Integer> apiaryIds = apiaries.stream().map(Apiaries::getApiaryId).toList();
        List<Hives> hives = hiveRepository.findByUserIdAndApiaryIdIn(userId, apiaryIds);

        List<ApiaryResponse> result = new ArrayList<>();
        for (Apiaries apiary : apiaries) {
            List<HiveResponse> hiveResponses = new ArrayList<>();
            for (Hives hive : hives) {
                if (apiary.getApiaryId().equals(hive.getApiaryId())) {
                    hiveResponses.add(HiveResponse.fromEntity(hive));
                }
            }
            result.add(ApiaryResponse.fromEntity(apiary, hiveResponses));
        }
        return result;
    }
}
