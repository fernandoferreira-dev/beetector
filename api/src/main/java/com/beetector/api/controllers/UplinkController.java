package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.request.TtnUplinkRequest;
import com.beetector.api.dtos.response.UplinkResponse;
import com.beetector.api.services.UplinkQueryService;
import com.beetector.api.services.UplinkService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;

/** Uplink radio metadata, per hive for owners and global for admins. */
@RestController
public class UplinkController implements ApiController {

    private static final String OWNER_OR_ADMIN =
        "hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)";

    private final UplinkQueryService uplinkQueryService;
    private final UplinkService uplinkService;
    private final byte[] secret;

    public UplinkController(UplinkQueryService uplinkQueryService,
                           UplinkService uplinkService,
                           @Value("${app.ttn.webhook-secret}") String secret) {
        this.uplinkQueryService = uplinkQueryService;
        this.uplinkService = uplinkService;
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping("/webhook/uplink")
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

    @GetMapping("/users/{userId}/hives/{hiveId}/uplinks/latest")
    @PreAuthorize(OWNER_OR_ADMIN)
    public ResponseEntity<UplinkResponse> getLatest(@PathVariable("userId") int userId,
                                                    @PathVariable("hiveId") int hiveId) {
        return uplinkQueryService.getLatest(userId, hiveId)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/users/{userId}/hives/{hiveId}/uplinks")
    @PreAuthorize(OWNER_OR_ADMIN)
    public List<UplinkResponse> getUplinks(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        return uplinkQueryService.getInterval(userId, hiveId, from, to);
    }

    @GetMapping("/uplinks")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UplinkResponse>> getAll(Pageable pageable) {
        return PagedResponse.of(uplinkQueryService.getAll(pageable));
    }
}
