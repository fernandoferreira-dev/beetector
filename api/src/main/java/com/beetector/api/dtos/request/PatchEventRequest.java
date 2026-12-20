package com.beetector.api.dtos.request;

import jakarta.validation.constraints.NotNull;

/**
 * Request to mark a hive event as read or unread.
 * @param read {@code true} to mark the event as read, {@code false} to mark it as unread
 */
public record PatchEventRequest(@NotNull Boolean read) {
}
