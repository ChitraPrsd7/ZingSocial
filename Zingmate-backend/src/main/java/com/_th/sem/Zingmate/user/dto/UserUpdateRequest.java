package com._th.sem.Zingmate.user.dto;

import com._th.sem.Zingmate.user.role.Role;
import lombok.Data;

import java.time.LocalDate;

@Data
public class UserUpdateRequest {
    private String email;
    private String password;
    private String firstName;
    private String lastName;
    private LocalDate dateOfBirth;
    private String gender;
    private String bio;
    private Role role;
    private Double latitude;
    private Double longitude;
    private Boolean profileLocked;

    // New fields
    private String about;
    private String workplace;
    private String currentCity;
    private String hometown;
    private String relationshipStatus;
    private String education;
    private Boolean showFriendsPublicly;
    private String website;
    private String interests;
}
