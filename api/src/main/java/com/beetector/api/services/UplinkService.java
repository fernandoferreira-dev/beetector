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

import java.util.Date;

/** Persists gateway uplinks, hive readings, and state-change events. */
@Service
public class UplinkService {

    private final GatewayRepository gatewayRepository;
    private final UplinkRepository uplinkRepository;
    private final HiveRepository hiveRepository;
    private final ReadingRepository readingRepository;
    private final EventService eventService;

    public UplinkService(GatewayRepository gatewayRepository, UplinkRepository uplinkRepository, HiveRepository hiveRepository, ReadingRepository readingRepository, EventService eventService) {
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

            // só estados diferentes de 1 (CALMA) geram evento
            Integer previousState = previous == null ? null : previous.getStateCode();
            eventService.recordStateChange(hive.getHiveId(), previousState, h.stateLastCode(), receivedAt);

            if (hive.getGatewayId() == null) hive.setGatewayId(gateway.getGatewayId());
            if (h.batteryPct() != null) hive.setBatteryPercentage(h.batteryPct());
            hiveRepository.save(hive);
        }
    }


}
