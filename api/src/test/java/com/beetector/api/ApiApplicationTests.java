package com.beetector.api;

import com.beetector.api.dtos.request.TtnUplinkRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@ActiveProfiles("test")
@SpringBootTest
class ApiApplicationTests {

    @Test
    void contextLoads() {
    }

    @Test
    void parsesWrappedTtnPayloadAndAlternateHiveFieldNames() throws Exception {
        String json = """
                {"data":{"end_device_ids":{"dev_eui":"70B3D57ED0079CA6"},
                "uplink_message":{"f_cnt":60,
                "decoded_payload":{"hives":[{"c6_id":"8ed50a","humidity_pct":69,
                "audio_level_db":-23,"state_code":3,"audio_freq_hz":424}]}}}}
                """;

        var wrapped = new ObjectMapper().readValue(json, TtnUplinkRequest.class);
        var request = wrapped.unwrapped();
        var hive = request.uplinkMessage().decodedPayload().hives().getFirst();

        Assertions.assertEquals("70B3D57ED0079CA6", request.endDeviceIds().devEui());
        Assertions.assertEquals("8ed50a", hive.hiveId());
        Assertions.assertEquals(69.0, hive.humidity());
        Assertions.assertEquals(-23.0, hive.soundDbfs());
        Assertions.assertEquals(3, hive.stateLastCode());
        Assertions.assertEquals(424, hive.freqHz());
    }

}
