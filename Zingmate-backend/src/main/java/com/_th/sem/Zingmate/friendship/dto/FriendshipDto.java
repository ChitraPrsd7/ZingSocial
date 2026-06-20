package com._th.sem.Zingmate.friendship.dto;

import com._th.sem.Zingmate.friendship.entity.FriendshipStatus;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class FriendshipDto {
    private String id;
    private String senderId;
    private String senderDisplayName;
    private String senderUserHandle;
    private String senderProfilePicture;
    private String receiverId;
    private String receiverDisplayName;
    private String receiverUserHandle;
    private String receiverProfilePicture;
    private FriendshipStatus status;
    private LocalDateTime createdAt;
    private String ago;
    private long getFriendCount;
}