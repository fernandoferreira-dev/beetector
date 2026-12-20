package com.beetector.api.dtos.response;

/**
 * Number of unread events of a user.
 * @param unread events not yet marked as read, across all the user's hives
 */
public record UnreadCountResponse(long unread) {
}
