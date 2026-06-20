package com._th.sem.Zingmate.chat.dto;

import com._th.sem.Zingmate.chat.entity.Message;
import com._th.sem.Zingmate.user.entity.Users;
import lombok.Data;

@Data
public class MessageResponse {
    private String id;
    private String conversationId;
    private String senderId;
    private String senderName;
    private String senderPhoto;
    private String content;
    private String fileUrl;
    private String fileType;
    private Integer duration;
    private String sentAt;
    private String status;
    private boolean isOwn;
    private boolean isDeleted;
    private boolean isUnsent;

    public static MessageResponse from(Message m, Users currentUser) {
        MessageResponse res = new MessageResponse();
        res.setId(m.getId());
        res.setConversationId(m.getConversation().getId());
        res.setSenderId(m.getSender().getId());
        res.setSenderName(m.getSender().getFirstName() + " " + m.getSender().getLastName());
        res.setSenderPhoto(m.getSender().getProfilePicture());
        res.setContent(m.getContent());
        res.setFileUrl(m.getFileUrl());
        res.setFileType(m.getFileType());
        res.setDuration(m.getDuration());
        res.setSentAt(m.getSentAt().toString());
        res.setStatus(m.getStatus().name());
        res.setOwn(m.getSender().getId().equals(currentUser.getId()));
        res.setDeleted(m.isDeleted());
        res.setUnsent(m.isUnsent());
        return res;
    }
}