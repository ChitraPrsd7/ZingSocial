package com._th.sem.Zingmate.config;

import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import com._th.sem.Zingmate.user.role.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private static final String ADMIN_EMAIL = "admin@zingmate.com";
    private static final String ADMIN_PASSWORD = "zingmate@123";
    private static final String ADMIN_FIRST_NAME = "Super";
    private static final String ADMIN_LAST_NAME = "Admin";
    private static final String ADMIN_USER_HANDLE = "super.admin"; // Unique userHandle
    private static final boolean IS_ACTIVE = true;

    @Override
    public void run(String... args) throws Exception {
        log.info("Super Admin creation process initiated.");
        if (userRepository.findByEmail(ADMIN_EMAIL).isEmpty()) {
            Users admin = new Users();
            admin.setEmail(ADMIN_EMAIL);
            admin.setUserHandle(ADMIN_USER_HANDLE); // Set unique userHandle
            admin.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));
            admin.setFirstName(ADMIN_FIRST_NAME);
            admin.setLastName(ADMIN_LAST_NAME);
            admin.setActive(IS_ACTIVE);
            admin.setRole(Role.ROLE_ADMIN);
            admin.setVerified(true); // Super admin is pre-verified
            admin.setCreatedDate(LocalDateTime.now()); // Set createdDate to avoid null
            userRepository.save(admin);
            log.info("Super Admin created successfully with email: {} and userHandle: {}",
                    ADMIN_EMAIL, ADMIN_USER_HANDLE);
        } else {
            log.info("Super Admin with email {} already exists.", ADMIN_EMAIL);
        }
    }
}