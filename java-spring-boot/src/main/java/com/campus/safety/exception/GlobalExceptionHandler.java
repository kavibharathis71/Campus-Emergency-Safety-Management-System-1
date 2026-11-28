package com.campus.safety.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.io.IOException;

/**
 * Concept 6 (BUILT-IN & CUSTOM EXCEPTIONS):
 * GlobalExceptionHandler handling custom exceptions plus NumberFormatException,
 * IOException, and DataAccessException.
 */
@ControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(EmergencyNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String handleEmergencyNotFound(EmergencyNotFoundException ex, Model model) {
        logger.warn("Emergency lookup failed: {}", ex.getMessage());
        model.addAttribute("errorTitle", "Emergency Record Not Found");
        model.addAttribute("errorMessage", ex.getMessage());
        return "error";
    }

    @ExceptionHandler(InvalidEmergencyException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String handleInvalidEmergency(InvalidEmergencyException ex, Model model) {
        logger.warn("Invalid emergency submission: {}", ex.getMessage());
        model.addAttribute("errorTitle", "Invalid Emergency Data");
        model.addAttribute("errorMessage", ex.getMessage());
        return "error";
    }

    @ExceptionHandler(NumberFormatException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String handleNumberFormat(NumberFormatException ex, Model model) {
        logger.error("Invalid numeric identifier supplied", ex);
        model.addAttribute("errorTitle", "Invalid ID Format");
        model.addAttribute("errorMessage", "A valid numeric identifier is required.");
        return "error";
    }

    @ExceptionHandler(IOException.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleIOException(IOException ex, Model model) {
        logger.error("File or CSV I/O operation failed", ex);
        model.addAttribute("errorTitle", "File Export / Upload Error");
        model.addAttribute("errorMessage", "Unable to complete file operation: " + ex.getMessage());
        return "error";
    }

    @ExceptionHandler(DataAccessException.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleDatabaseError(DataAccessException ex, Model model) {
        logger.error("MySQL database operation failed", ex);
        model.addAttribute("errorTitle", "Database Error");
        model.addAttribute("errorMessage", "A database error occurred while processing your request.");
        return "error";
    }
}
