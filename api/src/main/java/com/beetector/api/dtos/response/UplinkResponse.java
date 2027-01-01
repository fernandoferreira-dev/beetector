package com.beetector.api.dtos.response;

import com.beetector.api.models.Uplinks;

import java.util.Date;

/**
 * LoRa radio metadata of one uplink.
 * @param gatewayId gateway that sent the uplink
 * @param receivedAt uplink receipt time
 * @param fCnt LoRaWAN frame counter, may be null (TTN omits it when 0)
 * @param rssi received signal strength in dBm
 * @param snr signal-to-noise ratio in dB
 */
public record UplinkResponse(
    int gatewayId,
    Date receivedAt,
    Integer fCnt,
    Integer rssi,
    Double snr
) {
    public static UplinkResponse fromEntity(Uplinks uplink) {
        return new UplinkResponse(
            uplink.getGatewayId(),
            uplink.getReceivedAt(),
            uplink.getFCnt(),
            uplink.getRssi(),
            uplink.getSnr()
        );
    }
}
