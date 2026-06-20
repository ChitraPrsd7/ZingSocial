package com._th.sem.Zingmate.user.dto;

import com._th.sem.Zingmate.user.role.Role;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
public class UserProfileResponse {
    private String id;
    private String userHandle;
    private String displayName;
    private String profilePicture;
    private String coverPhoto;
    private String bio;
    private Role role;
    private boolean active;
    private boolean verified;
    private int friendCount;
    private long mutualFriendCount;
    private List<UserSummaryDto> mutualFriends;
    private List<UserSummaryDto> friends; // Full friends list with details
    private String email;
    private LocalDate dateOfBirth;
    private String gender;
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

    public void setPrivateFields(String email, LocalDate dateOfBirth, String gender) {
        this.email = email;
        this.dateOfBirth = dateOfBirth;
        this.gender = gender;
    }
}
