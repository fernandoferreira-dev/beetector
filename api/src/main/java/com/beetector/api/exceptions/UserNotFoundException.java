package com.beetector.api.exceptions;

/** Signals that a requested user does not exist. */
public class UserNotFoundException extends RuntimeException{
    /** Creates the exception with the missing user's identifier as its message. */
    public UserNotFoundException(String message) {super(message);}
}
