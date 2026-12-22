package com.beetector.api.exceptions;

/** Indicates that no resource matches a submitted claim code. */
public class ClaimCodeNotFoundException extends RuntimeException {
    public ClaimCodeNotFoundException(String code) {
        super(code);
    }
}
