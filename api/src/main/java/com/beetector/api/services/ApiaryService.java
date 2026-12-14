package com.beetector.api.services;

import com.beetector.api.dtos.request.PatchApiaryRequest;
import com.beetector.api.dtos.response.ApiaryResponse;
import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.exceptions.ApiaryNotFoundException;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.repositories.ApiaryRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.UserRepository;

import jakarta.transaction.Transactional;

import com.beetector.api.models.Apiaries;
import com.beetector.api.models.Hives;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ApiaryService {
    private final ApiaryRepository apiaryRepository;
    private final UserRepository userRepository;
    private final HiveRepository hiveRepository;

    public ApiaryService(
            ApiaryRepository apiaryRepository,
            UserRepository userRepository,
            HiveRepository hiveRepository) {
        this.apiaryRepository = apiaryRepository;
        this.userRepository = userRepository;
        this.hiveRepository = hiveRepository;
    }

    public Page<ApiaryResponse> getUserApiaries(Integer userId, Pageable pageable) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        Page<Apiaries> apiaries = apiaryRepository.findByUserIdOrderByApiaryNameAsc(userId, pageable);
        if (apiaries.isEmpty()) {
            return Page.empty(pageable);
        }

        List<Integer> apiaryIds = apiaries.getContent().stream()
                .map(Apiaries::getApiaryId)
                .toList();
        List<Hives> hives = hiveRepository.findByUserIdAndApiaryIdIn(userId, apiaryIds);
        Map<Integer, List<Hives>> hivesByApiaryId = hives.stream()
                .filter(hive -> hive.getApiaryId() != null)
                .collect(Collectors.groupingBy(Hives::getApiaryId));

        return apiaries.map(apiary -> {
            List<HiveResponse> hiveResponses = hivesByApiaryId
                    .getOrDefault(apiary.getApiaryId(), List.of())
                    .stream()
                    .map(HiveResponse::fromEntity)
                    .toList();

            return ApiaryResponse.fromEntity(apiary, hiveResponses);
        });
    }

    @Transactional
    public ApiaryResponse patchUserApiary(Integer userId, Integer apiaryId, PatchApiaryRequest request) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        Apiaries apiary = apiaryRepository.findByApiaryIdAndUserId(apiaryId, userId)
            .orElseThrow(() -> new ApiaryNotFoundException(String.valueOf(apiaryId)));

        if (request.name() != null) {
            apiary.setApiaryName(request.name());
        }
        if (request.latitude() != null) {
            apiary.setApiaryLat(request.latitude());
        }
        if (request.longitude() != null) {
            apiary.setApiaryLon(request.longitude());
        }

        Apiaries savedApiary = apiaryRepository.save(apiary);

        List<HiveResponse> hiveResponses = hiveRepository.findByUserIdAndApiaryIdIn(userId, List.of(apiaryId))
            .stream()
            .map(HiveResponse::fromEntity)
            .toList();

        return ApiaryResponse.fromEntity(savedApiary, hiveResponses);
    }
}
