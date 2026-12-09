package com.dxc.vending.api;

import com.dxc.vending.machine.MachineConflictException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.RestClientException;

import java.time.Instant;

@RestControllerAdvice
public class ApiExceptionHandler {
    public record ApiError(String code, String message, Instant timestamp) { }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ApiError> badRequest(IllegalArgumentException ex) {
        return response(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> validation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .findFirst().orElse("Request validation failed.");
        return response(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message);
    }

    @ExceptionHandler(MachineConflictException.class)
    ResponseEntity<ApiError> conflict(MachineConflictException ex) {
        return response(HttpStatus.CONFLICT, "MACHINE_CONFLICT", ex.getMessage());
    }

    @ExceptionHandler(RestClientException.class)
    ResponseEntity<ApiError> catalogueUnavailable(RestClientException ex) {
        return response(HttpStatus.SERVICE_UNAVAILABLE, "CATALOGUE_UNAVAILABLE", "The mock catalogue is unavailable. Check that the catalog-mock service is running.");
    }

    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<ApiError> illegalState(IllegalStateException ex) {
        return response(HttpStatus.SERVICE_UNAVAILABLE, "UPSTREAM_EMPTY", ex.getMessage());
    }

    private ResponseEntity<ApiError> response(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(new ApiError(code, message, Instant.now()));
    }
}
