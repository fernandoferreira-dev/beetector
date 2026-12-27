package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.request.CreateInspectionRequest;
import com.beetector.api.dtos.response.InspectionResponse;
import com.beetector.api.dtos.response.InspectionSummaryResponse;
import com.beetector.api.services.InspectionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Inspections of a user's hive. */
@RestController
@RequestMapping("/users/{userId}/hives/{hiveId}/inspections")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class InspectionController implements ApiController {

    private final InspectionService inspectionService;

    public InspectionController(InspectionService inspectionService) {
        this.inspectionService = inspectionService;
    }

    @PostMapping
    public ResponseEntity<InspectionResponse> create(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @Valid @RequestBody CreateInspectionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(inspectionService.create(userId, hiveId, request));
    }

    @GetMapping
    public ResponseEntity<List<InspectionSummaryResponse>> getAll(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        Pageable pageable
    ) {
        return PagedResponse.of(inspectionService.getAll(userId, hiveId, pageable));
    }

    @PutMapping("/{inspectionId}")
    public InspectionResponse update(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @PathVariable("inspectionId") int inspectionId,
        @Valid @RequestBody CreateInspectionRequest request
    ) {
        return inspectionService.update(userId, hiveId, inspectionId, request);
    }

    @GetMapping("/{inspectionId}")
    public InspectionResponse getOne(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @PathVariable("inspectionId") int inspectionId
    ) {
        return inspectionService.getOne(userId, hiveId, inspectionId);
    }
}
