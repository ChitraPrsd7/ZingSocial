package com._th.sem.Zingmate.user.dto;

import com._th.sem.Zingmate.user.role.Role;
import lombok.Data;

import java.time.LocalDate;

@Data
public class PrivateUserResponseDto {
    private String id;
    private String email;
    private String firstName;
    private String lastName;
    private String userHandle;
    private String profilePicture;
    private String bio;
    private String coverPhoto;
    private Role role;
    private boolean active;
    private boolean verified;
    private String gender;
    private LocalDate dateOfBirth;
    private boolean profileLocked;

    private boolean online;
    private String lastSeen;


    // New fields
    private String about;
    private String workplace;
    private String currentCity;
    private String hometown;
    private String relationshipStatus;
    private String education;
    private boolean showFriendsPublicly;
    private String website;
    private String interests;
}
