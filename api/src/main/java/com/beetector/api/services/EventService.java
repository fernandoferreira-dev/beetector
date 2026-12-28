package com.beetector.api.services;

import com.beetector.api.dtos.response.EventResponse;
import com.beetector.api.models.EventType;
import com.beetector.api.models.Events;
import com.beetector.api.models.Readings;
import com.beetector.api.repositories.EventRepository;
import com.beetector.api.repositories.HiveRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Date;

/** Records hive events and provides event queries for hives owned by a user. */
@Service
public class EventService {

    /** State code 1 (CALMA): the only state that does not generate an event. */
    private static final int STATE_CALMA = 1;
    private static final BigDecimal TEMPERATURE_LOW = BigDecimal.valueOf(10);
    private static final BigDecimal TEMPERATURE_HIGH = BigDecimal.valueOf(38);
    private static final BigDecimal HUMIDITY_LOW = BigDecimal.valueOf(30);
    private static final BigDecimal HUMIDITY_HIGH = BigDecimal.valueOf(80);
    private static final BigDecimal BALANCE_CHANGE_THRESHOLD = BigDecimal.valueOf(75);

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
     * Stores temperature and humidity events only when a reading enters an out-of-range condition.
     * @param hiveId hive that reported the measurements
     * @param previous previous reading, or null if the hive had none
     * @param current current reading
     * @param startedAt time the measurements were received
     */
    public void recordMeasurementEvents(int hiveId, Readings previous, Readings current, Date startedAt) {
        recordThresholdEvent(
            hiveId,
            previous == null ? null : previous.getTemperature(),
            current.getTemperature(),
            TEMPERATURE_LOW,
            TEMPERATURE_HIGH,
            EventType.TEMPERATURE_LOW,
            EventType.TEMPERATURE_HIGH,
            startedAt
        );
        recordThresholdEvent(
            hiveId,
            previous == null ? null : previous.getHumidityPct(),
            current.getHumidityPct(),
            HUMIDITY_LOW,
            HUMIDITY_HIGH,
            EventType.HUMIDITY_LOW,
            EventType.HUMIDITY_HIGH,
            startedAt
        );
    }

    /**
     * Stores a bee-balance event when the current day's balance first differs from yesterday's by 75% or more.
     * @param hiveId hive whose balance changed
     * @param previousDayBalance final balance from the previous day, or null if unavailable
     * @param previousCurrentDayBalance balance from an earlier reading today, or null if this is the first
     * @param currentDayBalance current daily balance
     * @param startedAt time the reading was received
     */
    public void recordDailyBalanceEvent(
        int hiveId,
        Integer previousDayBalance,
        Integer previousCurrentDayBalance,
        Integer currentDayBalance,
        Date startedAt
    ) {
        if (previousDayBalance == null || previousDayBalance == 0 || currentDayBalance == null) {
            return;
        }

        BigDecimal reference = BigDecimal.valueOf(previousDayBalance);
        BigDecimal observed = BigDecimal.valueOf(currentDayBalance);
        BigDecimal changePercent = observed.subtract(reference)
            .multiply(BigDecimal.valueOf(100))
            .divide(reference.abs(), 2, RoundingMode.HALF_UP);
        EventType currentType = balanceEventType(changePercent);
        if (currentType == null
            || balanceEventTypeFor(previousDayBalance, previousCurrentDayBalance) != null) {
            return;
        }

        Events event = new Events();
        event.setHiveId(hiveId);
        event.setEventType(currentType);
        event.setStateCode(0);
        event.setStartedAt(startedAt);
        event.setReferenceValue(reference);
        event.setObservedValue(observed);
        event.setThresholdValue(BALANCE_CHANGE_THRESHOLD);
        event.setChangePercent(changePercent);
        eventRepository.save(event);
    }

    private void recordThresholdEvent(
        int hiveId,
        Double previousValue,
        Double currentValue,
        BigDecimal lowThreshold,
        BigDecimal highThreshold,
        EventType lowType,
        EventType highType,
        Date startedAt
    ) {
        EventType previousType =
            thresholdEventType(previousValue, lowThreshold, highThreshold, lowType, highType);
        if (currentValue == null || previousType != null) {
            return;
        }

        EventType eventType = thresholdEventType(currentValue, lowThreshold, highThreshold, lowType, highType);
        if (eventType == null) {
            return;
        }

        Events event = new Events();
        event.setHiveId(hiveId);
        event.setEventType(eventType);
        event.setStateCode(0);
        event.setStartedAt(startedAt);
        event.setObservedValue(BigDecimal.valueOf(currentValue));
        event.setThresholdValue(eventType == lowType ? lowThreshold : highThreshold);
        eventRepository.save(event);
    }

    private EventType thresholdEventType(
        Double value,
        BigDecimal lowThreshold,
        BigDecimal highThreshold,
        EventType lowType,
        EventType highType
    ) {
        if (value == null) {
            return null;
        }
        BigDecimal measured = BigDecimal.valueOf(value);
        if (measured.compareTo(lowThreshold) < 0) {
            return lowType;
        }
        if (measured.compareTo(highThreshold) > 0) {
            return highType;
        }
        return null;
    }

    private EventType balanceEventTypeFor(int previousDayBalance, Integer currentDayBalance) {
        if (currentDayBalance == null) {
            return null;
        }
        BigDecimal change = BigDecimal.valueOf(currentDayBalance)
            .subtract(BigDecimal.valueOf(previousDayBalance))
            .multiply(BigDecimal.valueOf(100))
            .divide(BigDecimal.valueOf(previousDayBalance).abs(), 2, RoundingMode.HALF_UP);
        return balanceEventType(change);
    }

    private EventType balanceEventType(BigDecimal changePercent) {
        if (changePercent.compareTo(BALANCE_CHANGE_THRESHOLD) >= 0) {
            return EventType.BEE_BALANCE_UP_75;
        }
        if (changePercent.compareTo(BALANCE_CHANGE_THRESHOLD.negate()) <= 0) {
            return EventType.BEE_BALANCE_DOWN_75;
        }
        return null;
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
