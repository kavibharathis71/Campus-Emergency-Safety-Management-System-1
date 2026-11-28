package com.campus.safety.exception;

/**
 * Concept 6 (CUSTOM EXCEPTIONS): Thrown when emergency submission data fails validation.
 */
public class InvalidEmergencyException extends RuntimeException {
    public InvalidEmergencyException(String message) {
        super(message);
    }
}
