package com._th.sem.Zingmate.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor

public class RegisterResponse {

    private String email;
    private String userHandle;
    private String message;
    private boolean success;
}