package com.beetector.api.services;

import com.beetector.api.dtos.request.ClaimRequest;
import com.beetector.api.dtos.response.ClaimResponse;
import com.beetector.api.dtos.response.ClaimedResourceResponse;
import com.beetector.api.exceptions.ClaimCodeAlreadyUsedException;
import com.beetector.api.exceptions.ClaimCodeNotFoundException;
import com.beetector.api.exceptions.UserNotFoundException;
import com.beetector.api.models.Apiaries;
import com.beetector.api.models.Hives;
import com.beetector.api.repositories.ApiaryRepository;
import com.beetector.api.repositories.GatewayRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

/** Claims hive and apiary resources using their activation codes. */
@Service
public class ClaimService {
    private final UserRepository userRepository;
    private final ApiaryRepository apiaryRepository;
    private final HiveRepository hiveRepository;
    private final GatewayRepository gatewayRepository;

    public ClaimService(
            UserRepository userRepository,
            ApiaryRepository apiaryRepository,
            HiveRepository hiveRepository,
            GatewayRepository gatewayRepository
    ) {
        this.userRepository = userRepository;
        this.apiaryRepository = apiaryRepository;
        this.hiveRepository = hiveRepository;
        this.gatewayRepository = gatewayRepository;
    }

    /**
     * Associates the resource identified by the code with the requested user.
     *
     * @param userId owner receiving the resource
     * @param request claim code request
     * @return the claimed resource
     */
    @Transactional
    public ClaimResponse redeemCode(Integer userId, ClaimRequest request) {
        if (!userRepository.existsByUserId(userId)) {
            throw new UserNotFoundException(String.valueOf(userId));
        }

        String code = request.code().trim();

        var apiary = apiaryRepository.findByApiaryClaimCodeIgnoreCase(code);
        if (apiary.isPresent()) {
            return claimApiary(userId, code, apiary.get());
        }

        var hive = hiveRepository.findByHiveClaimCodeIgnoreCase(code);
        if (hive.isPresent()) {
            return claimHive(userId, code, hive.get());
        }

        throw new ClaimCodeNotFoundException(code);
    }

    private ClaimResponse claimApiary(Integer userId, String code, Apiaries apiary) {
        if (apiary.getUserId() != null) {
            throw new ClaimCodeAlreadyUsedException(code);
        }

        apiary.setUserId(userId);
        Apiaries saved = apiaryRepository.save(apiary);
        String name = saved.getApiaryName() != null
                ? saved.getApiaryName()
                : "Apiário #" + saved.getApiaryId();

        return new ClaimResponse(
                "Apiário ativado com sucesso!",
                List.of(new ClaimedResourceResponse("apiary", saved.getApiaryId(), name))
        );
    }

    private ClaimResponse claimHive(Integer userId, String code, Hives hive) {
        if (hive.getUserId() != null) {
            throw new ClaimCodeAlreadyUsedException(code);
        }

        hive.setUserId(userId);
        hive.setHiveActivatedAt(new Date());
        Hives saved = hiveRepository.save(hive);

        if (saved.getGatewayId() != null) {
            gatewayRepository.findById(saved.getGatewayId()).ifPresent(gateway -> {
                if (gateway.getUserId() == null) {
                    gateway.setUserId(userId);
                    gatewayRepository.save(gateway);
                }
            });
        }

        String name = saved.getHiveName() != null
                ? saved.getHiveName()
                : "Colmeia #" + saved.getHiveId();

        return new ClaimResponse(
                "Colmeia ativada com sucesso!",
                List.of(new ClaimedResourceResponse("hive", saved.getHiveId(), name))
        );
    }
}
