package com.beetector.api.exceptions;

/** Signals that a user account already uses the requested email address. */
public class EmailAlreadyExistsException extends RuntimeException{
    /** Creates the exception with the conflicting email as its message. */
    public EmailAlreadyExistsException(String message) {super(message);}
}
