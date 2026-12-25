package com.beetector.api.exceptions;

/** Indicates that a claim code is already associated with a user. */
public class ClaimCodeAlreadyUsedException extends RuntimeException {
    public ClaimCodeAlreadyUsedException(String code) {
        super(code);
    }
}
