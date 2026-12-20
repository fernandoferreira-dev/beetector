package com.beetector.api.models;

/** Kinds of hive events stored in the {@code events} table. */
public enum EventType {
    /** The hive reported a state other than CALMA (1) different from the previous one. */
    STATE_CHANGED
}
