package com._th.sem.Zingmate.chat.entity;

import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "conversations")
@Data
public class Conversation {

    @Id
    private String id = java.util.UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user1_id", nullable = false)
    private Users user1;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user2_id", nullable = false)
    private Users user2;

    @Column(name = "last_message_at")
    private LocalDateTime lastMessageAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    public void updateTimestamp() {
        if (lastMessageAt == null) {
            lastMessageAt = createdAt;
        }
    }

    public Users getOtherUser(Users currentUser) {
        return currentUser.getId().equals(user1.getId()) ? user2 : user1;
    }
}