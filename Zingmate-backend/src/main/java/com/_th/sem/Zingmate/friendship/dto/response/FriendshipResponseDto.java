package com._th.sem.Zingmate.friendship.dto.response;

import com._th.sem.Zingmate.friendship.entity.Friendship;
import com._th.sem.Zingmate.friendship.entity.FriendshipStatus;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class FriendshipResponseDto {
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
    private long friendCount;
    private long mutualFriendCount;
    private List<UserSummaryDto> mutualFriends;
    private String lastSeen;

    // Online status
    private boolean online;

    public static FriendshipResponseDto fromFriendship(Friendship friendship, long friendCount, String ago) {
        FriendshipResponseDto dto = new FriendshipResponseDto();
        dto.setId(friendship.getId());
        dto.setSenderId(friendship.getSender().getId());
        dto.setSenderDisplayName(friendship.getSender().getFirstName() + " " + friendship.getSender().getLastName());
        dto.setSenderUserHandle(friendship.getSender().getUserHandle());
        dto.setSenderProfilePicture(friendship.getSender().getProfilePicture());
        dto.setReceiverId(friendship.getReceiver().getId());
        dto.setReceiverDisplayName(friendship.getReceiver().getFirstName() + " " + friendship.getReceiver().getLastName());
        dto.setReceiverUserHandle(friendship.getReceiver().getUserHandle());
        dto.setReceiverProfilePicture(friendship.getReceiver().getProfilePicture());
        dto.setStatus(friendship.getStatus());
        dto.setCreatedAt(friendship.getCreatedDate());
        dto.setAgo(ago);
        dto.setFriendCount(friendCount);
        return dto;
    }
}