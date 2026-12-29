package com.beetector.api.models;

/** Kinds of hive events stored in the {@code events} table. */
public enum EventType {
    /** The hive reported a state other than CALMA (1) different from the previous one. */
    STATE_CHANGED,
    TEMPERATURE_HIGH,
    TEMPERATURE_LOW,
    HUMIDITY_HIGH,
    HUMIDITY_LOW,
    BEE_BALANCE_UP_75,
    BEE_BALANCE_DOWN_75,
    BEEHIVE_FALL
}
