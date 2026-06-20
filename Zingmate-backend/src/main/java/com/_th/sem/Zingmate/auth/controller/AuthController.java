package com._th.sem.Zingmate.auth.controller;

import com._th.sem.Zingmate.auth.dto.ForgetPassword.ForgotPasswordResponse;
import com._th.sem.Zingmate.auth.dto.ForgetPassword.ResetPasswordRequest;
import com._th.sem.Zingmate.auth.dto.RegisterRequest;
import com._th.sem.Zingmate.auth.dto.LoginRequest;
import com._th.sem.Zingmate.auth.dto.AuthResponse;
import com._th.sem.Zingmate.auth.dto.OtpRequest;
import com._th.sem.Zingmate.auth.dto.RegisterResponse;
import com._th.sem.Zingmate.auth.service.AuthService;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<GlobalApiResponse<RegisterResponse>> register(
            @Valid @RequestBody RegisterRequest request) {
        RegisterResponse result = authService.register(request);
        return ResponseEntity.ok(GlobalApiResponse.success("Registration successful", result));
    }

    @PostMapping("/login")
    public ResponseEntity<GlobalApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request) {
        AuthResponse result = authService.login(request);
        return ResponseEntity.ok(GlobalApiResponse.success("Login successful", result));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<GlobalApiResponse<AuthResponse>> verifyOtp(
            @Valid @RequestBody OtpRequest request) {
        AuthResponse result = authService.verifyOtp(request.getEmail(), request.getOtp());
        return ResponseEntity.ok(GlobalApiResponse.success("OTP verified", result));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<GlobalApiResponse<ForgotPasswordResponse>> forgotPassword(
            @RequestBody Map<String, String> body) {
        String email = body.get("email");
        ForgotPasswordResponse result = authService.forgotPassword(email);
        return ResponseEntity.ok(GlobalApiResponse.success("OTP sent successfully", result));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<GlobalApiResponse<String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        String result = authService.resetPassword(request.getEmail(), request);
        return ResponseEntity.ok(GlobalApiResponse.success("Password reset successful", result));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<GlobalApiResponse<ForgotPasswordResponse>> resendOtp(
            @RequestBody Map<String, String> body) {
        String email = body.get("email");
        String type = body.get("type");
        ForgotPasswordResponse result = authService.resendOtp(email, type);
        return ResponseEntity.ok(GlobalApiResponse.success("OTP resent successfully", result));
    }
}