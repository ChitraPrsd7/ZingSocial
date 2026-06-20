package com._th.sem.Zingmate.config;

import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Optional;

@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorProvider")
public class ApplicationAuditing {

    private static final String SYSTEM = "system";

    @Bean
    public AuditorAware<String> auditorProvider() {
        return () -> {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) return Optional.of(SYSTEM);

            Object principal = authentication.getPrincipal();
            if (principal instanceof Users userEntity) return Optional.of(userEntity.getEmail()); // Use email as auditor
            if (principal instanceof UserDetails userDetails) return Optional.of(userDetails.getUsername());
            if (principal instanceof Jwt jwt) return Optional.of(jwt.getSubject());
            return Optional.of(SYSTEM);
        };
    }
}