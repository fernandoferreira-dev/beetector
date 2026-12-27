package com.beetector.api.services;

import com.beetector.api.dtos.request.CreateInspectionRequest;
import com.beetector.api.dtos.response.InspectionResponse;
import com.beetector.api.dtos.response.InspectionSummaryResponse;
import com.beetector.api.models.Inspections;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.InspectionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

/** Creates and reads inspections of hives owned by a user. */
@Service
public class InspectionService {

    private final InspectionRepository inspectionRepository;
    private final HiveRepository hiveRepository;

    public InspectionService(InspectionRepository inspectionRepository, HiveRepository hiveRepository) {
        this.inspectionRepository = inspectionRepository;
        this.hiveRepository = hiveRepository;
    }

    /** Stores a new inspection. Throws 404 if the hive is not the user's. */
    public InspectionResponse create(int userId, int hiveId, CreateInspectionRequest request) {
        checkHiveOwner(userId, hiveId);

        Inspections inspection = new Inspections();
        inspection.setHiveId(hiveId);
        inspection.setUserId(userId);
        inspection.setInspectedAt(request.inspectedAt() != null
            ? request.inspectedAt()
            : LocalDateTime.now(BeeBalance.ZONE));
        inspection.setHasQueen(request.hasQueen());
        inspection.setInvasionObserved(request.invasionObserved());
        inspection.setNote(request.note());
        return InspectionResponse.fromEntity(inspectionRepository.save(inspection));
    }

    /** Replaces the answers and note of an inspection; the date is kept if not sent. */
    public InspectionResponse update(int userId, int hiveId, int inspectionId, CreateInspectionRequest request) {
        checkHiveOwner(userId, hiveId);
        Inspections inspection = inspectionRepository.findByInspectionIdAndHiveId(inspectionId, hiveId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inspeção não encontrada"));
        if (request.inspectedAt() != null) {
            inspection.setInspectedAt(request.inspectedAt());
        }
        inspection.setHasQueen(request.hasQueen());
        inspection.setInvasionObserved(request.invasionObserved());
        inspection.setNote(request.note());
        return InspectionResponse.fromEntity(inspectionRepository.save(inspection));
    }

    /** One page of a hive's inspections, newest first, without notes. */
    public Page<InspectionSummaryResponse> getAll(int userId, int hiveId, Pageable pageable) {
        checkHiveOwner(userId, hiveId);
        return inspectionRepository.findByHiveIdOrderByInspectedAtDesc(hiveId, pageable)
            .map(InspectionSummaryResponse::fromEntity);
    }

    /** One inspection with its note. Throws 404 if it is not from a hive of the user. */
    public InspectionResponse getOne(int userId, int hiveId, int inspectionId) {
        checkHiveOwner(userId, hiveId);
        return inspectionRepository.findByInspectionIdAndHiveId(inspectionId, hiveId)
            .map(InspectionResponse::fromEntity)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inspeção não encontrada"));
    }

    private void checkHiveOwner(int userId, int hiveId) {
        if (!hiveRepository.existsByHiveIdAndUserId(hiveId, userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada");
        }
    }
}
