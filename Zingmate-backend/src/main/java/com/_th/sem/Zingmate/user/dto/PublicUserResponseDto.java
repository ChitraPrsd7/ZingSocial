package com._th.sem.Zingmate.user.dto;

import lombok.Data;

@Data
public class PublicUserResponseDto {
    private String id;
    private String userHandle;
    private String displayName;
    private String profilePicture;
    private int friendCount;

    private boolean online;
    private String lastSeen;


}