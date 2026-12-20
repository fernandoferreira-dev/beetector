package com.beetector.api.services;

import com.beetector.api.dtos.response.EventResponse;
import com.beetector.api.models.EventType;
import com.beetector.api.models.Events;
import com.beetector.api.repositories.EventRepository;
import com.beetector.api.repositories.HiveRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Date;

/** Records hive events and provides event queries for hives owned by a user. */
@Service
public class EventService {

    /** State code 1 (CALMA): the only state that does not generate an event. */
    private static final int STATE_CALMA = 1;

    private final EventRepository eventRepository;
    private final HiveRepository hiveRepository;

    public EventService(EventRepository eventRepository, HiveRepository hiveRepository) {
        this.eventRepository = eventRepository;
        this.hiveRepository = hiveRepository;
    }

    /**
     * Stores a {@link EventType#STATE_CHANGED} event when a hive changes to a state other than CALMA (1).
     * Consecutive uplinks with the same state only generate one event (the first), and returns to CALMA
     * generate none. New events start unread.
     * @param hiveId hive that reported the state
     * @param previousState state of the previous reading, null if the hive had none
     * @param newState state reported by the new reading
     * @param startedAt time the state was received
     */
    public void recordStateChange(int hiveId, Integer previousState, Integer newState, Date startedAt) {
        if (!shouldRecord(previousState, newState)) {
            return;
        }

        Events event = new Events();
        event.setHiveId(hiveId);
        event.setEventType(EventType.STATE_CHANGED);
        event.setStateCode(newState);
        event.setPreviousState(previousState);
        event.setStartedAt(startedAt);
        eventRepository.save(event);
    }

    /**
     * Decides whether a state transition generates an event: the state must be known,
     * different from the previous one and different from CALMA (1).
     */
    static boolean shouldRecord(Integer previousState, Integer newState) {
        return newState != null && newState != STATE_CALMA && !newState.equals(previousState);
    }

    /**
     * Returns one page of the events of a hive owned by the user, newest first.
     * @param userId identifier of the user
     * @param hiveId identifier of the hive
     * @param unreadOnly true to return only events not yet marked as read
     * @param pageable requested page and size
     * @return event responses ordered by start time descending
     * @throws ResponseStatusException 404 if the hive is not the user's
     */
    public Page<EventResponse> getHiveEvents(int userId, int hiveId, boolean unreadOnly, Pageable pageable) {
        checkHiveOwner(userId, hiveId);

        Page<Events> events = unreadOnly
            ? eventRepository.findByHiveIdAndReadAtIsNullOrderByStartedAtDesc(hiveId, pageable)
            : eventRepository.findByHiveIdOrderByStartedAtDesc(hiveId, pageable);
        return events.map(EventResponse::fromEntity);
    }

    /**
     * Marks an event as read or unread. Marking an already read event as read keeps its original read time.
     * @param userId identifier of the user
     * @param hiveId identifier of the hive the event belongs to
     * @param eventId identifier of the event
     * @param read true to mark as read, false to mark as unread
     * @return the updated event
     * @throws ResponseStatusException 404 if the hive is not the user's or the event is not from that hive
     */
    @Transactional
    public EventResponse setRead(int userId, int hiveId, long eventId, boolean read) {
        checkHiveOwner(userId, hiveId);

        Events event = eventRepository.findByEventIdAndHiveId(eventId, hiveId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Evento não encontrado"));

        if (!read) {
            event.setReadAt(null);
        } else if (event.getReadAt() == null) {
            event.setReadAt(new Date());
        }
        return EventResponse.fromEntity(eventRepository.save(event));
    }

    /**
     * Counts the unread events across all hives of a user.
     * @param userId identifier of the user
     * @return number of events with no read time
     */
    public long countUnread(int userId) {
        return eventRepository.countUnreadByUserId(userId);
    }

    /**
     * Counts unread events for a hive owned by the user.
     * @param userId identifier of the user
     * @param hiveId identifier of the hive
     * @return number of unread events in the hive
     * @throws ResponseStatusException 404 if the hive is not the user's
     */
    public long countUnreadInHive(int userId, int hiveId) {
        checkHiveOwner(userId, hiveId);
        return eventRepository.countByHiveIdAndReadAtIsNull(hiveId);
    }

    private void checkHiveOwner(int userId, int hiveId) {
        if (!hiveRepository.existsByHiveIdAndUserId(hiveId, userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Colmeia não encontrada");
        }
    }
}
