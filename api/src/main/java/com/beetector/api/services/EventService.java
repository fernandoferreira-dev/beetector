package com.beetector.api.services;

import com.beetector.api.dtos.response.EventResponse;
import com.beetector.api.models.EventType;
import com.beetector.api.models.Events;
import com.beetector.api.models.Readings;
import com.beetector.api.repositories.EventRepository;
import com.beetector.api.repositories.HiveRepository;
import com.beetector.api.repositories.ReadingRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Date;
import java.util.List;

/** Records hive events and provides event queries for hives owned by a user. */
@Service
public class EventService {

    /** State code 1 (CALMA): the only state that does not generate an event. */
    private static final int STATE_CALMA = 1;

    private static final double TEMPERATURE_LOW = 10;
    private static final double TEMPERATURE_HIGH = 38;
    private static final double TEMPERATURE_MARGIN = 1;
    private static final double HUMIDITY_LOW = 30;
    private static final double HUMIDITY_HIGH = 80;
    private static final double HUMIDITY_MARGIN = 3;
    private static final BigDecimal BALANCE_CHANGE_THRESHOLD = BigDecimal.valueOf(75);
    private static final int BALANCE_MIN_DIFFERENCE = 20;

    private final EventRepository eventRepository;
    private final HiveRepository hiveRepository;
    private final ReadingRepository readingRepository;

    public EventService(
            EventRepository eventRepository,
            HiveRepository hiveRepository,
            ReadingRepository readingRepository) {
        this.eventRepository = eventRepository;
        this.hiveRepository = hiveRepository;
        this.readingRepository = readingRepository;
    }

    /**
     * Stores a {@link EventType#STATE_CHANGED} event when a hive changes to a state
     * other than CALMA (1).
     * Consecutive uplinks with the same state only generate one event (the first),
     * and returns to CALMA
     * generate none. New events start unread.
     * 
     * @param hiveId        hive that reported the state
     * @param previousState state of the previous reading, null if the hive had none
     * @param newState      state reported by the new reading
     * @param startedAt     time the state was received
     */
    public void recordStateChange(int hiveId, Integer previousState, Integer newState, Date startedAt) {
        if (!shouldRecord(previousState, newState)) {
            return;
        }

        Events event = newEvent(hiveId, EventType.STATE_CHANGED, startedAt);
        event.setStateCode(newState);
        event.setPreviousState(previousState);
        eventRepository.save(event);
    }

    /**
     * Stores temperature and humidity alerts. An alert is not repeated until the
     * value recovers
     * by a margin or the opposite limit is crossed.
     * 
     * @param hiveId    hive that reported the measurements
     * @param current   current reading, already saved
     * @param startedAt time the measurements were received
     */
    public void recordMeasurementEvents(int hiveId, Readings current, Date startedAt) {
        Double temperature = current.getTemperature();
        if (temperature != null && temperature > TEMPERATURE_HIGH) {
            recordThreshold(hiveId, EventType.TEMPERATURE_HIGH, temperature, TEMPERATURE_HIGH, startedAt);
        } else if (temperature != null && temperature < TEMPERATURE_LOW) {
            recordThreshold(hiveId, EventType.TEMPERATURE_LOW, temperature, TEMPERATURE_LOW, startedAt);
        }

        Double humidity = current.getHumidityPct();
        if (humidity != null && humidity > HUMIDITY_HIGH) {
            recordThreshold(hiveId, EventType.HUMIDITY_HIGH, humidity, HUMIDITY_HIGH, startedAt);
        } else if (humidity != null && humidity < HUMIDITY_LOW) {
            recordThreshold(hiveId, EventType.HUMIDITY_LOW, humidity, HUMIDITY_LOW, startedAt);
        }
    }

    /**
     * Stores an alert when two closed daily balances differ significantly.
     * 
     * @param hiveId      hive whose balance changed
     * @param previousDay final balance of the previous day
     * @param currentDay  final balance of the current day
     * @param startedAt   time the day was evaluated
     */
    public void recordDailyBalanceEvent(int hiveId, int previousDay, int currentDay, Date startedAt) {
        if (previousDay == 0 || Math.abs(currentDay - previousDay) < BALANCE_MIN_DIFFERENCE) {
            return;
        }

        BigDecimal reference = BigDecimal.valueOf(previousDay);
        BigDecimal observed = BigDecimal.valueOf(currentDay);
        BigDecimal change = observed.subtract(reference)
                .multiply(BigDecimal.valueOf(100))
                .divide(reference.abs(), 2, RoundingMode.HALF_UP);
        if (change.abs().compareTo(BALANCE_CHANGE_THRESHOLD) < 0) {
            return;
        }

        EventType type = change.signum() > 0 ? EventType.BEE_BALANCE_UP_75 : EventType.BEE_BALANCE_DOWN_75;
        Events event = newEvent(hiveId, type, startedAt);
        event.setReferenceValue(reference);
        event.setObservedValue(observed);
        event.setThresholdValue(BALANCE_CHANGE_THRESHOLD);
        event.setChangePercent(change);
        eventRepository.save(event);
    }

    private void recordThreshold(int hiveId, EventType type, double value, double limit, Date startedAt) {
        List<EventType> group = type == EventType.TEMPERATURE_HIGH || type == EventType.TEMPERATURE_LOW
                ? List.of(EventType.TEMPERATURE_HIGH, EventType.TEMPERATURE_LOW)
                : List.of(EventType.HUMIDITY_HIGH, EventType.HUMIDITY_LOW);
        Events last = eventRepository
                .findFirstByHiveIdAndEventTypeInOrderByStartedAtDesc(hiveId, group)
                .orElse(null);
        if (last != null && last.getEventType() == type && !recovered(hiveId, type, last.getStartedAt())) {
            return;
        }

        Events event = newEvent(hiveId, type, startedAt);
        event.setObservedValue(BigDecimal.valueOf(value));
        event.setThresholdValue(BigDecimal.valueOf(limit));
        eventRepository.save(event);
    }

    private boolean recovered(int hiveId, EventType type, Date since) {
        return switch (type) {
            case TEMPERATURE_HIGH -> readingRepository.existsByHiveIdAndReceivedAtAfterAndTemperatureLessThanEqual(
                    hiveId, since, TEMPERATURE_HIGH - TEMPERATURE_MARGIN);
            case TEMPERATURE_LOW -> readingRepository.existsByHiveIdAndReceivedAtAfterAndTemperatureGreaterThanEqual(
                    hiveId, since, TEMPERATURE_LOW + TEMPERATURE_MARGIN);
            case HUMIDITY_HIGH -> readingRepository.existsByHiveIdAndReceivedAtAfterAndHumidityPctLessThanEqual(
                    hiveId, since, HUMIDITY_HIGH - HUMIDITY_MARGIN);
            case HUMIDITY_LOW -> readingRepository.existsByHiveIdAndReceivedAtAfterAndHumidityPctGreaterThanEqual(
                    hiveId, since, HUMIDITY_LOW + HUMIDITY_MARGIN);
            default -> false;
        };
    }

    private Events newEvent(int hiveId, EventType type, Date startedAt) {
        Events event = new Events();
        event.setHiveId(hiveId);
        event.setEventType(type);
        event.setStateCode(0);
        event.setStartedAt(startedAt);
        return event;
    }

    /**
     * Decides whether a state transition generates an event: the state must be
     * known,
     * different from the previous one and different from CALMA (1).
     */
    static boolean shouldRecord(Integer previousState, Integer newState) {
        return newState != null && newState != STATE_CALMA && !newState.equals(previousState);
    }

    /**
     * Returns one page of the events of a hive owned by the user, newest first.
     * 
     * @param userId     identifier of the user
     * @param hiveId     identifier of the hive
     * @param unreadOnly true to return only events not yet marked as read
     * @param pageable   requested page and size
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
     * Marks an event as read or unread. Marking an already read event as read keeps
     * its original read time.
     * 
     * @param userId  identifier of the user
     * @param hiveId  identifier of the hive the event belongs to
     * @param eventId identifier of the event
     * @param read    true to mark as read, false to mark as unread
     * @return the updated event
     * @throws ResponseStatusException 404 if the hive is not the user's or the
     *                                 event is not from that hive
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
     * 
     * @param userId identifier of the user
     * @return number of events with no read time
     */
    public long countUnread(int userId) {
        return eventRepository.countByHive_UserIdAndReadAtIsNull(userId);
    }

    /**
     * Counts unread events for a hive owned by the user.
     * 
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

    // Cria evento apenas na passagem para true
    public void recordBeehiveFall(int hiveId, Boolean previous, Boolean current, Date startedAt) {
        if (!Boolean.TRUE.equals(current) || Boolean.TRUE.equals(previous)) {
            return;
        }
        eventRepository.save(newEvent(hiveId, EventType.BEEHIVE_FALL, startedAt));
    }
}
