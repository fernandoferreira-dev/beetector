package com.beetector.api.exceptions;

/** Signals that a requested billing e-mail does not exist or does not belong to the user. */
public class BillingEmailNotFoundException extends RuntimeException {
    public BillingEmailNotFoundException(String message) { super(message); }
}
