package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.dtos.response.ReadingResponse;
import com.beetector.api.services.ReadingsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/users/{userId}/hives/{hiveId}/readings")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class ReadingsController implements ApiController {

    private final ReadingsService readingsService;

    public ReadingsController(ReadingsService readingsService) {
        this.readingsService = readingsService;
    }

    @GetMapping("/latest")
    public ResponseEntity<ReadingResponse> getLatest(@PathVariable("userId") int userId,
                                                     @PathVariable("hiveId") int hiveId) {
        return readingsService.getLatest(userId, hiveId)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping
    public List<ReadingResponse> getReadings(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        return readingsService.getInterval(userId, hiveId, from, to);
    }
}
