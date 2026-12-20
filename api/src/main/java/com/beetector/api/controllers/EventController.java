package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import com.beetector.api.config.PagedResponse;
import com.beetector.api.dtos.request.PatchEventRequest;
import com.beetector.api.dtos.response.EventResponse;
import com.beetector.api.dtos.response.UnreadCountResponse;
import com.beetector.api.services.EventService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/users/{userId}")
@PreAuthorize("hasRole('ADMIN') or #userId == T(java.lang.Integer).parseInt(authentication.name)")
public class EventController implements ApiController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping("/hives/{hiveId}/events")
    public ResponseEntity<List<EventResponse>> getHiveEvents(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @RequestParam(name = "unread", defaultValue = "false") boolean unread,
        Pageable pageable
    ) {
        return PagedResponse.of(eventService.getHiveEvents(userId, hiveId, unread, pageable));
    }

    /**
     * Marks a hive event as read or unread.
     * <p>
     * {@code read=true} sets the read time to now (keeps the original time if already read).
     * {@code read=false} clears the read time, marking the event unread.
     * Returns the updated event.
     *
     * @param userId identifier of the user
     * @param hiveId identifier of the hive the event belongs to
     * @param eventId identifier of the event
     * @param request {@code true} to mark as read, {@code false} to mark as unread
     * @return the updated event response
     * @throws ResponseStatusException 404 if the hive is not the user's or the event is not from that hive
     */
    @PatchMapping("/hives/{hiveId}/events/{eventId}")
    public ResponseEntity<EventResponse> setEventRead(
        @PathVariable("userId") int userId,
        @PathVariable("hiveId") int hiveId,
        @PathVariable("eventId") long eventId,
        @Valid @RequestBody PatchEventRequest request
    ) {
        return ResponseEntity.ok(eventService.setRead(userId, hiveId, eventId, request.read()));
    }

    @GetMapping("/events/unread-count")
    public ResponseEntity<UnreadCountResponse> getUnreadCount(@PathVariable("userId") int userId) {
        return ResponseEntity.ok(new UnreadCountResponse(eventService.countUnread(userId)));
    }
}
