package com.campus.safety.exception;

/**
 * Concept 6 (CUSTOM EXCEPTIONS): Thrown when an emergency record cannot be found.
 */
public class EmergencyNotFoundException extends RuntimeException {
    public EmergencyNotFoundException(String message) {
        super(message);
    }
}
