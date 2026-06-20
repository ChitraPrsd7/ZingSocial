package com._th.sem.Zingmate.exception;

import com._th.sem.Zingmate.global.GlobalApiResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<GlobalApiResponse> handleValidationExceptions(MethodArgumentNotValidException ex) {
        log.error("Validation error: {}", ex.getMessage());

        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                errors.put(error.getField(), error.getDefaultMessage()));

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "Validation failed",
                errors,
                HttpStatus.BAD_REQUEST.name()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<GlobalApiResponse> handleEntityNotFoundException(EntityNotFoundException ex) {
        log.error("Entity not found: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                ex.getMessage(),
                null,
                HttpStatus.NOT_FOUND.name()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<GlobalApiResponse> handleIllegalArgumentException(IllegalArgumentException ex) {
        log.error("Illegal argument: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                ex.getMessage(),
                null,
                HttpStatus.BAD_REQUEST.name()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<GlobalApiResponse> handleSecurityException(SecurityException ex) {
        log.error("Security exception: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                ex.getMessage(),
                null,
                HttpStatus.FORBIDDEN.name()
        );
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<GlobalApiResponse> handleAccessDeniedException(AccessDeniedException ex) {
        log.error("Access denied: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "Access denied. You don't have permission to access this resource.",
                null,
                HttpStatus.FORBIDDEN.name()
        );
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<GlobalApiResponse> handleAuthenticationException(AuthenticationException ex) {
        log.error("Authentication failed: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "Authentication failed. Please check your credentials.",
                null,
                HttpStatus.UNAUTHORIZED.name()
        );
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<GlobalApiResponse> handleBadCredentialsException(BadCredentialsException ex) {
        log.error("Bad credentials: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "Invalid username or password",
                null,
                HttpStatus.UNAUTHORIZED.name()
        );
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<GlobalApiResponse> handleMaxUploadSizeExceededException(MaxUploadSizeExceededException ex) {
        log.error("File size exceeded: {}", ex.getMessage());

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "File size exceeds the maximum allowed limit",
                null,
                HttpStatus.PAYLOAD_TOO_LARGE.name()
        );
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(response);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<GlobalApiResponse> handleGenericException(Exception ex) {
        log.error("Unexpected error occurred: {}", ex.getMessage(), ex);

        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "An unexpected error occurred. Please try again later.",
                ex.getMessage(),
                HttpStatus.INTERNAL_SERVER_ERROR.name()
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
    }
}