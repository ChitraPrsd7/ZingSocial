package com._th.sem.Zingmate.auth.service;

import com._th.sem.Zingmate.auth.dto.ForgetPassword.ForgotPasswordResponse;
import com._th.sem.Zingmate.auth.dto.ForgetPassword.ResetPasswordRequest;
import com._th.sem.Zingmate.auth.dto.RegisterRequest;
import com._th.sem.Zingmate.auth.dto.LoginRequest;
import com._th.sem.Zingmate.auth.dto.AuthResponse;
import com._th.sem.Zingmate.auth.dto.RegisterResponse;

public interface AuthService {
    RegisterResponse register(RegisterRequest registerRequest);

    AuthResponse login(LoginRequest loginRequest);

    AuthResponse verifyOtp(String email, String otp);

    ForgotPasswordResponse forgotPassword(String email);

    String resetPassword(String email, ResetPasswordRequest request);

    ForgotPasswordResponse resendOtp(String email, String type);
}