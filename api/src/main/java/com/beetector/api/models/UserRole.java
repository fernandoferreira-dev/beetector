package com.beetector.api.models;

import lombok.Getter;

/** Roles assigned to user accounts for authorization. */
@Getter
public enum UserRole {
    USER("user"),
    ADMIN("admin");

    private final String role;

    UserRole(String role) {
        this.role = role;
    }
}
