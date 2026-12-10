package com.beetector.api.services;

import com.beetector.api.dtos.response.ReadingResponse;
import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Optional;

/** Provides reading queries for hives owned by a user. */
@Service
public class ReadingsService {

    private final ReadingRepository readingRepository;
    private final HiveRepository hiveRepository;

    public ReadingsService(ReadingRepository readingRepository,
                           HiveRepository hiveRepository) {
        this.readingRepository = readingRepository;
        this.hiveRepository = hiveRepository;
    }

    /**
     * Returns the latest reading of a hive owned by the user.
     * @return the reading, or empty if the hive has none
     * @throws ResponseStatusException 404 if the hive is not the user's
     */
    public Optional<ReadingResponse> getLatest(int userId, int hiveId) {
        checkHiveOwner(userId, hiveId);

        return readingRepository.findFirstByHiveIdOrderByReceivedAtDesc(hiveId)
            .map(latest -> {
                Instant at = latest.getReceivedAt().toInstant();
                return toResponses(hiveId, at, at).getLast();
            });
    }

    /**
     * Returns the readings of a hive owned by the user, oldest first.
     * Defaults to the 2 days before {@code to}, and {@code to} defaults to now.
     * @throws ResponseStatusException 400 if from is after to
     */
    public List<ReadingResponse> getInterval(int userId, int hiveId, Instant from, Instant to) {
        checkHiveOwner(userId, hiveId);

        Instant end = to != null ? to : Instant.now();
        Instant start = from != null ? from : end.minus(2, ChronoUnit.DAYS);
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' tem de ser anterior a 'to'");
        }
        return toResponses(hiveId, start, end);
    }

    private List<ReadingResponse> toResponses(int hiveId, Instant from, Instant to) {
        Instant dayStart = from.atZone(BeeBalance.ZONE).toLocalDate()
            .atStartOfDay(BeeBalance.ZONE).toInstant();

        List<Readings> readings = readingRepository
            .findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(hiveId, Date.from(dayStart), Date.from(to));
        List<Integer> balances = BeeBalance.dailyBalances(readings);

        List<ReadingResponse> result = new ArrayList<>();
        for (int i = 0; i < readings.size(); i++) {
            Readings r = readings.get(i);
            if (!r.getReceivedAt().toInstant().isBefore(from)) {
                result.add(ReadingResponse.fromEntity(r, balances.get(i)));
            }
        }
        return result;
    }

    private void checkHiveOwner(int userId, int hiveId) {
        Hives hive = hiveRepository.findById((long) hiveId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada"));
        if (hive.getUserId() != userId) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada");
        }
    }
}
