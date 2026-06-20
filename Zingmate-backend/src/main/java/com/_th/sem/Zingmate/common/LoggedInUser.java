package com._th.sem.Zingmate.common;

import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LoggedInUser {

    private static final Logger logger = LoggerFactory.getLogger(LoggedInUser.class);

    private final UserRepository userRepository;

    /**
     * Retrieves the currently logged-in user from the security context.
     *
     * @return The Users entity of the logged-in user.
     * @throws EntityNotFoundException if no user is found with the email from the security context.
     * @throws IllegalStateException if the security context is not authenticated or principal is invalid.
     */
    public Users getLoggedInUser() {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            throw new IllegalStateException("No authentication found in security context");
        }

        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal == null || !(principal instanceof UserDetails)) {
            throw new IllegalStateException("Principal is not a UserDetails instance");
        }

        UserDetails userDetails = (UserDetails) principal;
        String email = userDetails.getUsername();

        logger.debug("Retrieving logged-in user with email: {}", email);

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("No user found with email: " + email));
    }

    /**
     * Retrieves the role of the currently logged-in user.
     *
     * @return The role as a String (e.g., "ROLE_USER" or "ROLE_ADMIN").
     * @throws EntityNotFoundException if no user is found.
     */
    public String getLoggedInUserRole() {
        Users user = getLoggedInUser();
        return user.getRole().name(); // Now accessible since Role is a top-level public enum
    }
}