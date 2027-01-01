package com.beetector.api.services;

import com.beetector.api.dtos.response.UplinkResponse;
import com.beetector.api.models.Readings;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import com.beetector.api.repositories.UplinkRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.Optional;

/** Provides read access to uplink radio metadata. */
@Service
public class UplinkQueryService {

    private final UplinkRepository uplinkRepository;
    private final ReadingRepository readingRepository;
    private final HiveRepository hiveRepository;

    public UplinkQueryService(UplinkRepository uplinkRepository,
                              ReadingRepository readingRepository,
                              HiveRepository hiveRepository) {
        this.uplinkRepository = uplinkRepository;
        this.readingRepository = readingRepository;
        this.hiveRepository = hiveRepository;
    }

    /** Uplink of the latest reading of the user's hive, empty if there is none. */
    public Optional<UplinkResponse> getLatest(int userId, int hiveId) {
        checkHiveOwner(userId, hiveId);

        return readingRepository.findFirstByHiveIdOrderByReceivedAtDesc(hiveId)
            .flatMap(reading -> uplinkRepository.findById(reading.getUplinkId()))
            .map(UplinkResponse::fromEntity);
    }

    /** Uplinks of the user's hive, oldest first. Defaults to the 2 days before {@code to} (or now). */
    public List<UplinkResponse> getInterval(int userId, int hiveId, Instant from, Instant to) {
        checkHiveOwner(userId, hiveId);

        Instant end = to != null ? to : Instant.now();
        Instant start = from != null ? from : end.minus(2, ChronoUnit.DAYS);
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' tem de ser anterior a 'to'");
        }

        Date fromDate = Date.from(start);
        Date toDate = Date.from(end);

        List<Long> uplinkIds = readingRepository
            .findByHiveIdAndReceivedAtBetween(hiveId, fromDate, toDate)
            .stream()
            .map(Readings::getUplinkId)
            .distinct()
            .toList();

        if (uplinkIds.isEmpty()) {
            return List.of();
        }

        return uplinkRepository
            .findByUplinkIdInAndReceivedAtBetweenOrderByReceivedAtAsc(uplinkIds, fromDate, toDate)
            .stream()
            .map(UplinkResponse::fromEntity)
            .toList();
    }

    /** One page of all uplinks, newest first. */
    public Page<UplinkResponse> getAll(Pageable pageable) {
        Pageable page = PageRequest.of(
            pageable.getPageNumber(), pageable.getPageSize(), Sort.by(Sort.Direction.DESC, "receivedAt"));
        return uplinkRepository.findAll(page).map(UplinkResponse::fromEntity);
    }

    private void checkHiveOwner(int userId, int hiveId) {
        if (!hiveRepository.existsByHiveIdAndUserId(hiveId, userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada");
        }
    }
}
