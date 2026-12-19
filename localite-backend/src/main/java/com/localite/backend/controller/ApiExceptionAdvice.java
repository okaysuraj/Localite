package com.localite.backend.controller;

import java.util.Map;
import java.util.NoSuchElementException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionAdvice {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionAdvice.class);

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> status(ResponseStatusException error) {
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("message",
            error.getReason() == null ? "The request could not be completed." : error.getReason()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<?> notFound(NoSuchElementException error) {
        return ResponseEntity.status(404).body(Map.of("message",
            error.getMessage() == null ? "Resource not found." : error.getMessage()));
    }

    @ExceptionHandler({
        IllegalArgumentException.class,
        NumberFormatException.class,
        ClassCastException.class,
        org.springframework.http.converter.HttpMessageNotReadableException.class
    })
    public ResponseEntity<?> invalid(Exception error) {
        String message = error instanceof IllegalArgumentException && error.getMessage() != null
            ? error.getMessage()
            : "Check the submitted information.";
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> conflict(DataIntegrityViolationException error) {
        return ResponseEntity.status(409).body(Map.of("message", "This record conflicts with existing data."));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<?> tooLarge(Exception error) {
        return ResponseEntity.status(413).body(Map.of("message", "This file exceeds the upload limit."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> unexpected(Exception error) {
        log.error("Unhandled API exception", error);
        return ResponseEntity.status(500).body(Map.of("message", "Something went wrong. Please try again."));
    }
}
