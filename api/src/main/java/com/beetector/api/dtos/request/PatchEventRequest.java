package com.beetector.api.dtos.request;

import jakarta.validation.constraints.NotNull;

/**
 * Request to mark an event as read or unread.
 * @param read true to mark the event as read, false to mark it as unread
 */
public record PatchEventRequest(@NotNull Boolean read) {
}
