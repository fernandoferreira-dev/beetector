package com.beetector.api.services;

import com.beetector.api.dtos.request.TtnUplinkRequest;
import com.beetector.api.models.Gateways;
import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;
import com.beetector.api.models.Uplinks;
import com.beetector.api.repositories.GatewayRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import com.beetector.api.repositories.UplinkRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalTime;
import java.util.Date;
import java.util.List;

/** Persists gateway uplinks, hive readings, and generated events. */
@Service
public class UplinkService {

    /** Time after which the heuristic model no longer changes the daily balance. */
    private static final LocalTime DAY_CLOSE = LocalTime.of(20, 0);

    private final GatewayRepository gatewayRepository;
    private final UplinkRepository uplinkRepository;
    private final HiveRepository hiveRepository;
    private final ReadingRepository readingRepository;
    private final EventService eventService;

    public UplinkService(
        GatewayRepository gatewayRepository,
        UplinkRepository uplinkRepository,
        HiveRepository hiveRepository,
        ReadingRepository readingRepository,
        EventService eventService
    ) {
        this.gatewayRepository = gatewayRepository;
        this.uplinkRepository = uplinkRepository;
        this.hiveRepository = hiveRepository;
        this.readingRepository = readingRepository;
        this.eventService = eventService;
    }

    /**
     * Processes a TTN uplink, ignoring malformed payloads and duplicate gateway timestamps.
     * @param request uplink notification received from TTN
     */
    @Transactional
    public void process(TtnUplinkRequest request) {
        request = request.unwrapped();
        var msg = request.uplinkMessage();
        if (msg == null || msg.decodedPayload() == null || msg.decodedPayload().hives() == null) {
            return; // o decoder falhou ou não é um uplink de dados
        }
        var payload = msg.decodedPayload();
        Date receivedAt = Date.from(msg.receivedAt());

        Gateways gateway = gatewayRepository.findByDevEui(request.endDeviceIds().devEui())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gateway desconhecido"));

        // o TTN pode reenviar o mesmo uplink
        if (uplinkRepository.existsByGatewayIdAndReceivedAt(gateway.getGatewayId(), receivedAt)) return;

        gateway.setBatteryMv(payload.gatewayBatteryMv());
        gateway.setBatteryPct(payload.gatewayBatteryPct());
        gateway.setLastSeenAt(receivedAt);
        gatewayRepository.save(gateway);

        var rx = (msg.rxMetadata() == null || msg.rxMetadata().isEmpty()) ? null : msg.rxMetadata().get(0);

        Uplinks uplink = new Uplinks();
        uplink.setGatewayId(gateway.getGatewayId());
        uplink.setReceivedAt(receivedAt);
        uplink.setFCnt(msg.fCnt());
        uplink.setGatewayBatteryMv(payload.gatewayBatteryMv());
        uplink.setGatewayBatteryPct(payload.gatewayBatteryPct());
        if (rx != null) {
            uplink.setRssi(rx.rssi());
            uplink.setSnr(rx.snr());
            uplink.setTtnGatewayId(rx.gatewayIds().gatewayId());
        }
        uplink = uplinkRepository.save(uplink);

        for (var h : payload.hives()) {
            Hives hive = hiveRepository.findByC6Id(h.hiveId()).orElse(null);
            if (hive == null) continue; // colmeia que ainda não está registada

            Boolean previousFall = readingRepository
                .findFirstByHiveIdAndBeehiveFallIsNotNullOrderByReceivedAtDesc(hive.getHiveId())
                .map(Readings::getBeehiveFall)
                .orElse(null);

            Readings previous = readingRepository
                .findFirstByHiveIdOrderByReceivedAtDesc(hive.getHiveId()).orElse(null);

            Readings reading = new Readings();
            reading.setUplinkId(uplink.getUplinkId());
            reading.setHiveId(hive.getHiveId());
            reading.setReceivedAt(receivedAt);
            reading.setTemperature(h.temperature());
            reading.setHumidityPct(h.humidity());
            reading.setBeeCount(h.beeCount());
            reading.setAudioLevelDb(h.soundDbfs());
            reading.setAudioFreqHz(h.freqHz());
            reading.setStateCode(h.stateLastCode());
            reading.setStateWorstCode(h.stateWorstCode());
            reading.setBatteryMv(h.batteryMv());
            reading.setBatteryPct(h.batteryPct());
            reading.setBeehiveFall(h.beehiveFall());
            readingRepository.save(reading);

            // Só estados diferentes de 1 (CALMA) geram eventos de estado.
            Integer previousState = previous == null ? null : previous.getStateCode();
            eventService.recordBeehiveFall(hive.getHiveId(), previousFall, h.beehiveFall(), receivedAt);            eventService.recordStateChange(hive.getHiveId(), previousState, h.stateLastCode(), receivedAt);
            eventService.recordMeasurementEvents(hive.getHiveId(), reading, receivedAt);
            recordDailyBalanceEvent(hive.getHiveId(), reading);

            if (hive.getGatewayId() == null) hive.setGatewayId(gateway.getGatewayId());
            if (h.batteryPct() != null) hive.setBatteryPercentage(h.batteryPct());
            hiveRepository.save(hive);
        }
    }

    /** Compares today with yesterday, once, on the first reading at or after the day close. */
    private void recordDailyBalanceEvent(int hiveId, Readings current) {
        var today = current.getReceivedAt().toInstant().atZone(BeeBalance.ZONE).toLocalDate();
        Date todayStart = Date.from(today.atStartOfDay(BeeBalance.ZONE).toInstant());
        Date yesterdayStart = Date.from(today.minusDays(1).atStartOfDay(BeeBalance.ZONE).toInstant());
        Date close = Date.from(today.atTime(DAY_CLOSE).atZone(BeeBalance.ZONE).toInstant());
        if (current.getReceivedAt().before(close)) return;

        List<Readings> readings = readingRepository.findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(
            hiveId, yesterdayStart, current.getReceivedAt());

        boolean alreadyClosed = readings.stream().anyMatch(r ->
            !r.getReadingId().equals(current.getReadingId()) && !r.getReceivedAt().before(close));
        if (alreadyClosed) return;

        var yesterdayReadings = readings.stream().filter(r -> r.getReceivedAt().before(todayStart)).toList();
        var todayReadings = readings.stream().filter(r -> !r.getReceivedAt().before(todayStart)).toList();
        if (!hasCounts(yesterdayReadings) || !hasCounts(todayReadings)) return;

        eventService.recordDailyBalanceEvent(
            hiveId,
            BeeBalance.dailyBalances(yesterdayReadings).getLast(),
            BeeBalance.dailyBalances(todayReadings).getLast(),
            current.getReceivedAt()
        );
    }

    private static boolean hasCounts(List<Readings> readings) {
        return readings.stream().filter(r -> r.getBeeCount() != null).count() >= 2;
    }
}
