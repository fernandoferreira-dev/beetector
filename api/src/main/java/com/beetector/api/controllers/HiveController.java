package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.response.HiveResponse;
import com.beetector.api.services.HiveService;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users/{userId}/hives")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class HiveController implements ApiController {

    private final HiveService hiveService;
    public HiveController(HiveService hiveService) {
        this.hiveService = hiveService;
    }

    @GetMapping
    public ResponseEntity<List<HiveResponse>> getUserHives(
        @PathVariable("userId") int userId,
        Pageable pageable
    ) {
        return PagedResponse.of(hiveService.getUserHives(userId, pageable));
    }

    @GetMapping("/favourites")
    public ResponseEntity<List<HiveResponse>> getUserFavorited(
        @PathVariable("userId") int userId,
        Pageable pageable
    ) {
        return PagedResponse.of(hiveService.getUserFavoritedHives(userId, pageable));
    }
}
