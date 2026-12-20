package com.beetector.api.dtos.response;

import com.beetector.api.models.EventType;
import com.beetector.api.models.Events;

import java.math.BigDecimal;
import java.util.Date;

/**
 * Hive event returned by the events endpoint.
 * @param eventId event identifier
 * @param hiveId hive the event belongs to
 * @param eventType kind of event
 * @param stateCode state code the hive changed to (0 SEM_SINAL, 1 CALMA, 2 ATIVA, 3 SEM_RAINHA, 4 ALARME)
 * @param previousState state code of the previous reading, null if there was none
 * @param startedAt time the event was received
 * @param notifiedAt time the user was notified, null if not notified yet
 * @param readAt time the user marked the event as read, null if unread
 * @param read whether the event was already read (readAt is not null)
 * @param observedValue observed value, for threshold based events
 * @param referenceValue reference value, for threshold based events
 * @param thresholdValue threshold that was crossed, for threshold based events
 * @param changePercent percentage change, for threshold based events
 */
public record EventResponse(
    Long eventId,
    int hiveId,
    EventType eventType,
    int stateCode,
    Integer previousState,
    Date startedAt,
    Date notifiedAt,
    Date readAt,
    boolean read,
    BigDecimal observedValue,
    BigDecimal referenceValue,
    BigDecimal thresholdValue,
    BigDecimal changePercent
) {
    /**
     * Maps an event entity to its response.
     * @param event persisted event entity
     * @return public event fields
     */
    public static EventResponse fromEntity(Events event) {
        return new EventResponse(
            event.getEventId(),
            event.getHiveId(),
            event.getEventType(),
            event.getStateCode(),
            event.getPreviousState(),
            event.getStartedAt(),
            event.getNotifiedAt(),
            event.getReadAt(),
            event.getReadAt() != null,
            event.getObservedValue(),
            event.getReferenceValue(),
            event.getThresholdValue(),
            event.getChangePercent()
        );
    }
}
