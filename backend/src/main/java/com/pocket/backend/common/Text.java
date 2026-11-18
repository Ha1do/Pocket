package com.pocket.backend.common;

public final class Text {

    private Text() {
    }

    /** Trims user input and turns empty strings into null so the DB stays clean. */
    public static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
