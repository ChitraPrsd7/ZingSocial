package com._th.sem.Zingmate.chat.entity;

import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "message_reads", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"message_id", "user_id"})
})
@Data
public class MessageRead {
    @Id
    private String id = java.util.UUID.randomUUID().toString();

    @ManyToOne
    @JoinColumn(name = "message_id")
    private Message message;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private Users user;

    private LocalDateTime readAt = LocalDateTime.now();
}