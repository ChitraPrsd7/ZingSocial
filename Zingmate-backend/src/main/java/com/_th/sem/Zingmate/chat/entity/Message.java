package com._th.sem.Zingmate.chat.entity;

import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "messages")
@Data
public class Message {

    @Id
    private String id = java.util.UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conversation_id", nullable = false)
    private Conversation conversation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private Users sender;

    @Column(columnDefinition = "TEXT")
    private String content;

    private String fileUrl;
    private String fileType; // image, video, audio, voice, file
    private Integer duration; // seconds for voice

    @Enumerated(EnumType.STRING)
    private MessageStatus status = MessageStatus.SENT;

    private boolean isDeleted = false;
    private boolean isUnsent = false;

    @Column(name = "sent_at")
    private LocalDateTime sentAt = LocalDateTime.now();

    public enum MessageStatus {
        SENT, DELIVERED, READ
    }
}