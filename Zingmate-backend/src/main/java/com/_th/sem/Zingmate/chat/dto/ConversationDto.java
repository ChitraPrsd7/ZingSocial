package com._th.sem.Zingmate.chat.dto;

import com._th.sem.Zingmate.chat.entity.Conversation;
import com._th.sem.Zingmate.user.entity.Users;
import lombok.Data;

import java.time.Duration;
import java.time.LocalDateTime;

@Data
public class ConversationDto {
    private String id;
    private String otherUserId;
    private String otherUserHandle;
    private String otherUserName;
    private String otherUserPhoto;
    private String lastMessageTimeAgo;
    private boolean isOnline;

    public static ConversationDto from(Conversation conv, Users currentUser) {
        Users other = conv.getOtherUser(currentUser);
        ConversationDto dto = new ConversationDto();
        dto.setId(conv.getId());
        dto.setOtherUserId(other.getId());
        dto.setOtherUserHandle(other.getUserHandle());
        dto.setOtherUserName(other.getFirstName() + " " + other.getLastName());
        dto.setOtherUserPhoto(other.getProfilePicture());
        dto.setLastMessageTimeAgo(formatTimeAgo(conv.getLastMessageAt()));
        dto.setOnline(other.isOnline());
        return dto;
    }

    private static String formatTimeAgo(LocalDateTime time) {
        if (time == null) return "Just now";
        Duration d = Duration.between(time, LocalDateTime.now());
        long minutes = d.toMinutes();
        long hours = d.toHours();
        long days = d.toDays();

        if (minutes < 1) return "Just now";
        if (minutes < 60) return minutes + "m ago";
        if (hours < 24) return hours + "h ago";
        return days + "d ago";
    }
}