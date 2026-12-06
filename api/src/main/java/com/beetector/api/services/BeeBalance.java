package com.beetector.api.services;

import com.beetector.api.models.Readings;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

/**
 * Estimates the net hive population delta using a deterministic heuristic model.
 *
 * <p><strong>Rationale:</strong> Due to hardware constraints, the entrance sensor
 * captures non-directional passage counts (N) without distinguishing incoming
 * from outgoing bees. In the absence of labeled ground-truth data required to fit
 * a statistical distribution, directionality weights D(h) are derived from the
 * circadian foraging behavior of <em>Apis mellifera</em>.
 *
 * <p><strong>Limitations:</strong> Does not account for meteorological anomalies,
 * swarming events, or variance/confidence bounds. The cumulative daily balance
 * must be reset at 00:00 to prevent drift error.
 *
 * @see <a href="../../docs/hive-flux-heuristic-model.en.md">Heuristic Model Documentation (EN)</a>
 * @see <a href="../../docs/hive-flux-heuristic-model.pt.md">Documentação do Modelo Heurístico (PT)</a>
 */
public final class BeeBalance {

    public static final ZoneId ZONE = ZoneId.of("Europe/Lisbon");
    private static final int MIN_PASSAGES = 5;
    private static final double D_OUT = 0.8;
    private static final double D_IN = -0.8;

    private BeeBalance() {}

    /** @return the weight D for a local time of day */
    static double weight(LocalTime t) {
        if (t.isBefore(LocalTime.of(7, 30)) || !t.isBefore(LocalTime.of(20, 0))) return 0; // noite
        if (t.isBefore(LocalTime.of(10, 30))) return D_OUT;                                // manhã
        if (t.isBefore(LocalTime.of(16, 30))) return 0;                                    // meio-dia
        return D_IN;                                                                       // fim de tarde
    }

    /**
     * Estimated variation of the hive: -(N x D), or 0 if N is below the noise threshold.
     * @param passages passages counted in the block
     * @param at moment of the reading
     * @return negative = net exit, positive = net entry
     */
    public static int estimate(int passages, Instant at) {
        if (passages < MIN_PASSAGES) return 0;
        double d = weight(at.atZone(ZONE).toLocalTime());
        return (int) Math.round(-(passages * d));
    }

    /** Passages between two cumulative counter values; a decrease is treated as a C6 reset. */
    static int passages(int previous, int current) {
        return current >= previous ? current - previous : current;
    }

    /**
     * Running balance of each reading since local midnight (resets every day).
     * @param readings readings of one hive, oldest first
     * @return one balance per reading, in the same order
     */
    public static List<Integer> dailyBalances(List<Readings> readings) {
        List<Integer> result = new ArrayList<>();
        LocalDate day = null;
        Integer previousCount = null;
        int balance = 0;

        for (Readings r : readings) {
            Instant at = r.getReceivedAt().toInstant();
            LocalDate date = at.atZone(ZONE).toLocalDate();
            if (!date.equals(day)) {
                day = date;
                balance = 0;
            }

            Integer count = r.getBeeCount();
            if (count != null) {
                if (previousCount != null) {
                    balance += estimate(passages(previousCount, count), at);
                }
                previousCount = count;
            }
            result.add(balance);
        }
        return result;
    }
}
