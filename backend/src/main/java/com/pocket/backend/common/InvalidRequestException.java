package com.pocket.backend.common;

/** A request that passed bean validation but breaks a cross-field business rule. */
public class InvalidRequestException extends RuntimeException {

    private final String field;

    public InvalidRequestException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
