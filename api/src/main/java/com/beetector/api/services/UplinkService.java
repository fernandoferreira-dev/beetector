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

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/** Persists gateway uplinks, hive readings, and generated events. */
@Service
public class UplinkService {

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

        for (var    h : payload.hives()) {
            Hives hive = hiveRepository.findByC6Id(h.hiveId()).orElse(null);
            if (hive == null) continue; // colmeia que ainda não está registada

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
            readingRepository.save(reading);

            // Só estados diferentes de 1 (CALMA) geram eventos de estado.
            Integer previousState = previous == null ? null : previous.getStateCode();
            eventService.recordStateChange(hive.getHiveId(), previousState, h.stateLastCode(), receivedAt);
            eventService.recordMeasurementEvents(hive.getHiveId(), previous, reading, receivedAt);
            recordDailyBalanceEvent(hive.getHiveId(), reading);

            if (hive.getGatewayId() == null) hive.setGatewayId(gateway.getGatewayId());
            if (h.batteryPct() != null) hive.setBatteryPercentage(h.batteryPct());
            hiveRepository.save(hive);
        }
    }

    private void recordDailyBalanceEvent(int hiveId, Readings current) {
        Instant currentAt = current.getReceivedAt().toInstant();
        LocalDate currentDate = currentAt.atZone(BeeBalance.ZONE).toLocalDate();
        LocalDate previousDate = currentDate.minusDays(1);
        Instant previousDayStart = previousDate.atStartOfDay(BeeBalance.ZONE).toInstant();

        List<Readings> readings = new ArrayList<>();
        readingRepository.findFirstByHiveIdAndReceivedAtBeforeOrderByReceivedAtDesc(
            hiveId,
            Date.from(previousDayStart)
        ).ifPresent(readings::add);
        readings.addAll(readingRepository.findByHiveIdAndReceivedAtBetweenOrderByReceivedAtAsc(
            hiveId,
            Date.from(previousDayStart),
            Date.from(currentAt)
        ));

        List<Integer> balances = BeeBalance.dailyBalances(readings);
        Integer previousDayBalance = null;
        Integer previousCurrentDayBalance = null;
        Integer currentDayBalance = null;
        for (int i = 0; i < readings.size(); i++) {
            Readings reading = readings.get(i);
            LocalDate readingDate = reading.getReceivedAt().toInstant().atZone(BeeBalance.ZONE).toLocalDate();
            if (readingDate.equals(previousDate)) {
                previousDayBalance = balances.get(i);
            } else if (readingDate.equals(currentDate)) {
                if (current.getReadingId().equals(reading.getReadingId())) {
                    currentDayBalance = balances.get(i);
                } else {
                    previousCurrentDayBalance = balances.get(i);
                }
            }
        }

        eventService.recordDailyBalanceEvent(
            hiveId,
            previousDayBalance,
            previousCurrentDayBalance,
            currentDayBalance,
            current.getReceivedAt()
        );
    }


}
