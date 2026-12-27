package com.beetector.api.exceptions;

/** Signals that a requested address does not exist or does not belong to the user. */
public class AddressNotFoundException extends RuntimeException {
    public AddressNotFoundException(String message) { super(message); }
}
