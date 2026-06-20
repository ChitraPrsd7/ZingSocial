package com._th.sem.Zingmate.global;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class GlobalApiResponse<T> {

    private LocalDateTime timestamp;
    private String message;
    private T data;
    private String status;   // e.g., "SUCCESS" or "ERROR"

    public GlobalApiResponse(LocalDateTime timestamp,
                             String message,
                             T data,
                             String status) {
        this.timestamp = timestamp;
        this.message = message;
        this.data = data;
        this.status = status;
    }

    /** Create a success response */
    public static <T> GlobalApiResponse<T> success(String message, T data) {
        return new GlobalApiResponse<>(
                LocalDateTime.now(),
                message,
                data,
                "SUCCESS"
        );
    }

    /** Create an error/failure response */
    public static <T> GlobalApiResponse<T> error(String message, T data) {
        return new GlobalApiResponse<>(
                LocalDateTime.now(),
                message,
                data,
                "ERROR"
        );
    }
}