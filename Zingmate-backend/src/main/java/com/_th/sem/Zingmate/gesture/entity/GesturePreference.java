package com._th.sem.Zingmate.gesture.entity;

import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "gesture_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GesturePreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private Users user;

    @Column(name = "gesture_enabled", nullable = false)
    private Boolean gestureEnabled = false;

    @Column(name = "confidence_threshold")
    private Double confidenceThreshold = 0.85;

    @Column(name = "cooldown_ms")
    private Integer cooldownMs = 800;

    @Column(name = "scroll_speed")
    private Integer scrollSpeed = 400;

    @Column(name = "camera_resolution")
    private String cameraResolution = "640x480";

    @Column(name = "custom_mappings", columnDefinition = "TEXT")
    private String customMappings;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
