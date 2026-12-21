package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.dtos.request.TtnUplinkRequest;
import com.beetector.api.services.UplinkService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/webhook")
public class WebhookController implements ApiController {

    private final UplinkService uplinkService;
    private final byte[] secret;

    public WebhookController(UplinkService uplinkService,
                             @Value("${app.ttn.webhook-secret}") String secret) {
        this.uplinkService = uplinkService;
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping("/uplink")
    public ResponseEntity<Void> uplink(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String received,
            @RequestBody TtnUplinkRequest request
    ) {
        if (received == null || !MessageDigest.isEqual(secret, received.getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        uplinkService.process(request);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/downlink")
    public String downlink() {
        return "Sucess!";
    }
}
