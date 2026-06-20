package com._th.sem.Zingmate.gesture.entity;

import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "gesture_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GestureLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private Users user;

    @Column(name = "gesture_type", nullable = false, length = 50)
    private String gestureType;

    @Column(name = "action_triggered", length = 100)
    private String actionTriggered;

    @Column(name = "confidence_score")
    private Double confidenceScore;

    @Column(name = "page_context", length = 255)
    private String pageContext;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    @PrePersist
    protected void onCreate() {
        if (this.timestamp == null) {
            this.timestamp = LocalDateTime.now();
        }
    }
}
