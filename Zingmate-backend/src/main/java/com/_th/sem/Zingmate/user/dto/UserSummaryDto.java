package com._th.sem.Zingmate.user.dto;

import lombok.Data;

import java.util.List;

@Data
public class UserSummaryDto {
    private String id;
    private String userHandle;
    private String displayName;
    private String profilePicture;
    private int friendCount;
    private long mutualFriendCount;
    private List<UserSummaryDto> mutualFriends;
    private String lastSeen;

    // Online status
    private boolean online;

    // Distance for location-based recommendations
    private Double distance;
}