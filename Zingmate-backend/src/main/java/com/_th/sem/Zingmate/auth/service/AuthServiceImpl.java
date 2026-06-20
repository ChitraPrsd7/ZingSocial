package com._th.sem.Zingmate.auth.service;

import com._th.sem.Zingmate.auth.dto.ForgetPassword.ForgotPasswordResponse;
import com._th.sem.Zingmate.auth.dto.ForgetPassword.ResetPasswordRequest;
import com._th.sem.Zingmate.auth.dto.RegisterRequest;
import com._th.sem.Zingmate.auth.dto.LoginRequest;
import com._th.sem.Zingmate.auth.dto.AuthResponse;
import com._th.sem.Zingmate.auth.dto.RegisterResponse;
import com._th.sem.Zingmate.auth.entity.Token;
import com._th.sem.Zingmate.auth.repository.TokenRepository;
import com._th.sem.Zingmate.security.CustomUserDetails;
import com._th.sem.Zingmate.security.JwtUtil;
import com._th.sem.Zingmate.security.UserDetailsServiceImpl;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import com._th.sem.Zingmate.user.role.Role;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Random;

@Service
@Slf4j
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UserDetailsServiceImpl userDetailsServiceImpl;
    private final TokenRepository tokenRepository;
    private final EmailService emailService;
    private final Random random = new Random();

    @Override
    public RegisterResponse register(RegisterRequest request) {
        log.info("Registering user: {}", request);

        // Validate email uniqueness
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Email is already registered");
        }

        // Validate date of birth (must be at least 13 years old)
        if (request.getDateOfBirth() != null && request.getDateOfBirth().isAfter(LocalDate.now().minusYears(13))) {
            throw new IllegalArgumentException("User must be at least 13 years old");
        }

        // Generate and validate unique user handle
        String proposedUserHandle = request.getFirstName().trim().toLowerCase() + "." + request.getLastName().trim().toLowerCase();
        String uniqueUserHandle = generateUniqueUserHandle(proposedUserHandle);

        if (userRepository.findByUserHandle(uniqueUserHandle).isPresent()) {
            throw new IllegalArgumentException("Username is already taken. Please choose a different name.");
        }

        // Map request to entity
        Users user = new Users();
        user.setEmail(request.getEmail());
        user.setUserHandle(uniqueUserHandle);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setDateOfBirth(request.getDateOfBirth() != null ? request.getDateOfBirth() : null);
        user.setGender(request.getGender());
        user.setRole(Role.ROLE_USER);
        user.setActive(true);
        user.setVerified(false);
        user.setCreatedDate(LocalDateTime.now()); // Explicitly set createdDate
        String otp = generateOtp();
        user.setOtp(otp);
        user.setOtpRequestedTime(LocalDateTime.now());
        log.info("OTP generated for registration: {} at time: {}", otp, user.getOtpRequestedTime());

        // Save user
        log.info("Saving user: {}", user);
        userRepository.save(user);

        // Send OTP email
        emailService.sendOtpEmail(user.getEmail(), otp, user.getFirstName());

        return new RegisterResponse(
                user.getEmail(),
                uniqueUserHandle,
                "Registration successful! Please verify your email.",
                true
        );
    }

    private String generateUniqueUserHandle(String proposed) {
        String handle = proposed;
        int attempt = 0;
        while (userRepository.findByUserHandle(handle).isPresent()) {
            attempt++;
            handle = proposed + "_" + (random.nextInt(9000) + 1000); // Append random 4-digit number
            if (attempt > 10) {
                throw new IllegalArgumentException("Unable to generate unique userHandle");
            }
        }
        return handle;
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        Users user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        if (!user.isVerified()) {
            throw new IllegalArgumentException("Please verify your email.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getEmail(), request.getPassword())
            );
        } catch (BadCredentialsException e) {
            throw new BadCredentialsException("Incorrect email or password");
        }

        UserDetails userDetails = userDetailsServiceImpl.loadUserByUsername(request.getEmail());
        String accessToken = jwtUtil.generateAccessToken(userDetails);
        String refreshToken = jwtUtil.generateRefreshToken(userDetails);

        tokenRepository.findByUser(user).ifPresentOrElse(existing -> {
            existing.setRefreshToken(refreshToken);
            existing.setIsExpired(false);
            tokenRepository.save(existing);
        }, () -> {
            Token token = new Token();
            token.setUser(user);
            token.setRefreshToken(refreshToken);
            token.setIsExpired(false);
            tokenRepository.save(token);
        });

        user.setOnline(true);
        user.setLastActive(LocalDateTime.now());
        userRepository.save(user);

        return new AuthResponse(accessToken, user.getEmail(), user.getId(), "Login successful");
    }

    @Override
    public AuthResponse verifyOtp(String email, String otp) {
        Users user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        log.info("Verifying OTP for email: {}, provided OTP: {}", email, otp);

        if (user.getOtp() == null || !user.getOtp().equals(otp)) {
            throw new IllegalArgumentException("Invalid OTP. Please try again.");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = user.getOtpRequestedTime().plusMinutes(5);

        if (expiry.isBefore(now)) {
            throw new IllegalArgumentException("OTP expired. Please request a new one.");
        }

        user.setVerified(true);
        user.setOtp(null);
        user.setOtpRequestedTime(null);
        userRepository.save(user);

        return new AuthResponse(null, email, user.getId(), "OTP verified successfully. You can now log in.");
    }

    @Override
    public ForgotPasswordResponse forgotPassword(String email) {
        Users user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        String otp = generateOtp();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = now.plusMinutes(5);

        user.setResetOtp(otp);
        user.setResetOtpExpiry(expiry);
        userRepository.save(user);

        emailService.sendForgotPasswordOtp(user.getEmail(), otp, user.getFirstName());

        return new ForgotPasswordResponse(
                "OTP sent to your email.",
                user.getEmail(),
                expiry
        );
    }

    @Override
    public String resetPassword(String email, ResetPasswordRequest request) {
        Users user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        LocalDateTime now = LocalDateTime.now();

        if (user.getResetOtp() == null || !user.getResetOtp().equals(request.getOtp())
                || user.getResetOtpExpiry() == null
                || user.getResetOtpExpiry().isBefore(now)) {
            throw new IllegalArgumentException("Invalid or expired OTP");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setResetOtp(null);
        user.setResetOtpExpiry(null);
        userRepository.save(user);

        return "Password reset successfully. You can now log in.";
    }

    @Override
    public ForgotPasswordResponse resendOtp(String email, String type) {
        Users user = userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));

        String otp = generateOtp();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiry = now.plusMinutes(5);

        if ("register".equalsIgnoreCase(type)) {
            if (user.isVerified()) {
                throw new IllegalArgumentException("User is already verified.");
            }
            user.setOtp(otp);
            user.setOtpRequestedTime(now);
            userRepository.save(user);
            emailService.sendOtpEmail(user.getEmail(), otp, user.getFirstName());
        } else if ("reset".equalsIgnoreCase(type)) {
            user.setResetOtp(otp);
            user.setResetOtpExpiry(expiry);
            userRepository.save(user);
            emailService.sendForgotPasswordOtp(user.getEmail(), otp, user.getFirstName());
        } else {
            throw new IllegalArgumentException("Invalid OTP type: " + type);
        }

        return new ForgotPasswordResponse(
                "OTP resent to your email.",
                user.getEmail(),
                expiry
        );
    }

    private String generateOtp() {
        return String.valueOf(100000 + random.nextInt(900000));
    }
} 