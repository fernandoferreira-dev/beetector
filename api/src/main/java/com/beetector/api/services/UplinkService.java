package com.beetector.api.services;

import com.beetector.api.dtos.request.TtnUplinkRequest;
import com.beetector.api.models.Events;
import com.beetector.api.models.Gateways;
import com.beetector.api.models.Hives;
import com.beetector.api.models.Readings;
import com.beetector.api.models.Uplinks;
import com.beetector.api.repositories.EventRepository;
import com.beetector.api.repositories.GatewayRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import com.beetector.api.repositories.UplinkRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Date;
import java.util.Objects;

/** Persists gateway uplinks, hive readings, and state-change events. */
@Service
public class UplinkService {

    private final GatewayRepository gatewayRepository;
    private final UplinkRepository uplinkRepository;
    private final HiveRepository hiveRepository;
    private final ReadingRepository readingRepository;
    private final EventRepository eventRepository;

    public UplinkService(GatewayRepository gatewayRepository, UplinkRepository uplinkRepository, HiveRepository hiveRepository, ReadingRepository readingRepository, EventRepository eventRepository) {
        this.gatewayRepository = gatewayRepository;
        this.uplinkRepository = uplinkRepository;
        this.hiveRepository = hiveRepository;
        this.readingRepository = readingRepository;
        this.eventRepository = eventRepository;
    }

    /**
     * Processes a TTN uplink, ignoring malformed payloads and duplicate gateway timestamps.
     * @param request uplink notification received from TTN
     */
    @Transactional
    public void process(TtnUplinkRequest request) {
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
            reading.setTemperatureC(h.temperature());
            reading.setHumidityPct(h.humidity());
            reading.setBeeCount(h.beeCount());
            reading.setBeeDelta(beeDelta(previous, h.beeCount()));
            reading.setAudioLevelDb(h.soundDbfs());
            reading.setAudioFreqHz(h.freqHz());
            reading.setStateCode(h.stateLastCode());
            reading.setStateWorstCode(h.stateWorstCode());
            reading.setBatteryMv(h.batteryMv());
            reading.setBatteryPct(h.batteryPct());
            readingRepository.save(reading);

            Integer previousState = previous == null ? null : previous.getStateCode();
            if (!Objects.equals(previousState, h.stateLastCode())) {
                Events event = new Events();
                event.setHiveId(hive.getHiveId());
                event.setStateCode(h.stateLastCode());
                event.setPreviousState(previousState);
                event.setStartedAt(receivedAt);
                eventRepository.save(event);
            }

            if (hive.getGatewayId() == null) hive.setGatewayId(gateway.getGatewayId());
            if (h.batteryPct() != null) hive.setBatteryPercentage(h.batteryPct());
            hiveRepository.save(hive);
        }
    }

    // contador de 16 bits: se desceu, assume-se reinício do C6 e o valor atual já é o delta
    private Integer beeDelta(Readings previous, Integer current) {
        if (previous == null || previous.getBeeCount() == null || current == null) return null;
        return current >= previous.getBeeCount() ? current - previous.getBeeCount() : current;
    }
}