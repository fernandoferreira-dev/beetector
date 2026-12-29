package com.beetector.api.dtos.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonAlias;

import java.time.Instant;
import java.util.List;

/** TTN webhook payload containing device identity and an uplink message. */
public record TtnUplinkRequest(
        @JsonProperty("end_device_ids") EndDeviceIds endDeviceIds,
        @JsonProperty("uplink_message") UplinkMessage uplinkMessage,
        @JsonProperty("data") TtnUplinkRequest data
) {
    public TtnUplinkRequest unwrapped() {
        return data == null ? this : data;
    }

        /** TTN identifiers for the device that produced the uplink. */
    public record EndDeviceIds(@JsonProperty("dev_eui") String devEui) {}

        /** Radio metadata, receipt time, and decoded application payload for one uplink. */
    public record UplinkMessage(
            @JsonProperty("f_cnt") Integer fCnt, // o TTN omite-o quando é 0
            @JsonProperty("received_at") Instant receivedAt,
            @JsonProperty("decoded_payload") DecodedPayload decodedPayload,
            @JsonProperty("rx_metadata") List<RxMetadata> rxMetadata
    ) {}

        /** Decoded gateway telemetry and readings reported by hives. */
    public record DecodedPayload(
            @JsonProperty("gateway_battery_mv") Integer gatewayBatteryMv,
            @JsonProperty("gateway_battery_pct") Integer gatewayBatteryPct,
            List<HiveData> hives
    ) {}

        /** Signal measurements for one receiving TTN gateway. */
    public record RxMetadata(
            @JsonProperty("gateway_ids") GatewayIds gatewayIds,
            Integer rssi,
            Double snr
    ) {}

        /** Identifier of the TTN gateway that received the uplink. */
    public record GatewayIds(@JsonProperty("gateway_id") String gatewayId) {}

        /** Sensor values and state codes reported for one hive. */
    public record HiveData(
            @JsonProperty("hive_id") @JsonAlias("c6_id") String hiveId,
            Double temperature,
            @JsonProperty("humidity") @JsonAlias("humidity_pct") Double humidity,
            @JsonProperty("sound_dbfs") @JsonAlias("audio_level_db") Double soundDbfs,
            @JsonProperty("bee_count") Integer beeCount,
            @JsonProperty("state_worst_code") Integer stateWorstCode,
            @JsonProperty("state_last_code") @JsonAlias("state_code") Integer stateLastCode,
            @JsonProperty("freq_hz") @JsonAlias("audio_freq_hz") Integer freqHz,
            @JsonProperty("battery_mv") Integer batteryMv,
            @JsonProperty("battery_pct") Integer batteryPct,
            @JsonProperty("beehive_fall") Boolean beehiveFall
    ) {}
}