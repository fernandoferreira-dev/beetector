package com.beetector.api.services;

import com.beetector.api.dtos.response.ApiaryResponse;
import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.repositories.ApiaryRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import com.beetector.api.repositories.UserRepository;
import com.beetector.api.models.Apiaries;
import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ApiaryService {
    private final ApiaryRepository apiaryRepository;
    private final UserRepository userRepository;
    private final HiveRepository hiveRepository;
    private final ReadingRepository readingRepository;

    public ApiaryService(
        ApiaryRepository apiaryRepository,
        UserRepository userRepository,
        HiveRepository hiveRepository,
        ReadingRepository readingRepository) {
        this.apiaryRepository = apiaryRepository;
        this.userRepository = userRepository;
        this.hiveRepository = hiveRepository;
        this.readingRepository = readingRepository;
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
        List<Integer> hiveIds = hives.stream()
            .map(Hives::getHiveId)
            .toList();

        List<Readings> latestReadings = hiveIds.isEmpty()
            ? List.of()
            : readingRepository.findLatestForHives(hiveIds);

        Map<Integer, Readings> latestReadingByHiveId = latestReadings.stream()
            .collect(Collectors.toMap(Readings::getHiveId, Function.identity()));
        Map<Integer, List<Hives>> hivesByApiaryId = hives.stream()
            .filter(hive -> hive.getApiaryId() != null)
            .collect(Collectors.groupingBy(Hives::getApiaryId));

        return apiaries.map(apiary -> {
            List<HiveResponse> hiveResponses = hivesByApiaryId
                .getOrDefault(apiary.getApiaryId(), List.of())
                .stream()
                .map(hive -> HiveResponse.fromEntities(
                    hive,
                    latestReadingByHiveId.get(hive.getHiveId())))
                .toList();

            return ApiaryResponse.fromEntity(apiary, hiveResponses);
        });
    }
}
