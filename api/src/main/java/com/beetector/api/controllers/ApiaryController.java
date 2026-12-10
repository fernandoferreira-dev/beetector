package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.response.ApiaryResponse;
import com.beetector.api.services.ApiaryService;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users/{userId}/apiaries")
@PreAuthorize(
    "hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)"
)

public class ApiaryController implements ApiController {
    private final ApiaryService apiaryService;

    public ApiaryController(ApiaryService apiaryService) {
        this.apiaryService = apiaryService;
    }

    @GetMapping
    public ResponseEntity<List<ApiaryResponse>> getUserApiaries(
        @PathVariable("userId") int userId,
        Pageable pageable
    ) {
        return PagedResponse.of(apiaryService.getUserApiaries(userId, pageable));
    }
}
