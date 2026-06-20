package com._th.sem.Zingmate.global;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.LocalDateTime;

public class BaseController {

    public ResponseEntity<GlobalApiResponse> successResponse(Object data) {
        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                "Success",
                data,
                HttpStatus.OK.name()
        );
        return ResponseEntity.ok(response);
    }

    public ResponseEntity<GlobalApiResponse> successResponse(Object data, String message) {
        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                message,
                data,
                HttpStatus.OK.name()
        );
        return ResponseEntity.ok(response);
    }

    public ResponseEntity<GlobalApiResponse> successResponse(Object data, String message, HttpStatus status) {
        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                message,
                data,
                status.name()
        );
        return ResponseEntity.status(status).body(response);
    }

    public ResponseEntity<GlobalApiResponse> errorResponse(HttpStatus status, String message, Exception exception) {
        GlobalApiResponse response = new GlobalApiResponse(
                LocalDateTime.now(),
                message,
                exception.getMessage(),
                status.name()
        );
        return ResponseEntity.status(status).body(response);
    }
}