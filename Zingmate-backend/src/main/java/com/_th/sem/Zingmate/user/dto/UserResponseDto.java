package com._th.sem.Zingmate.user.dto;

import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.role.Role;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class UserResponseDto {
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
    private int friendCount;
    private String gender;
    private LocalDate dateOfBirth;
    private boolean profileLocked;
    private long mutualFriendCount;
    private List<UserSummaryDto> mutualFriends;
    private List<UserSummaryDto> friends; // Full friends list

    // Online status fields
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

    public UserResponseDto(Users user, int friendCount, long mutualFriendCount, List<UserSummaryDto> mutualFriends) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.firstName = user.getFirstName();
        this.lastName = user.getLastName();
        this.userHandle = user.getUserHandle();
        this.profilePicture = user.getProfilePicture();
        this.bio = user.getBio();
        this.coverPhoto = user.getCoverPhoto();
        this.role = user.getRole();
        this.active = user.isActive();
        this.verified = user.isVerified();
        this.friendCount = friendCount;
        this.gender = user.getGender();
        this.dateOfBirth = user.getDateOfBirth();
        this.profileLocked = user.isProfileLocked();
        this.mutualFriendCount = mutualFriendCount;
        this.mutualFriends = mutualFriends;

        // Online status
        this.online = user.isOnline();
        this.lastSeen = null; // Will be set by service if needed

        // New fields
        this.about = user.getAbout();
        this.workplace = user.getWorkplace();
        this.currentCity = user.getCurrentCity();
        this.hometown = user.getHometown();
        this.relationshipStatus = user.getRelationshipStatus();
        this.education = user.getEducation();
        this.showFriendsPublicly = user.isShowFriendsPublicly();
        this.website = user.getWebsite();
        this.interests = user.getInterests();
    }
}