package com._th.sem.Zingmate.clips.entity;

import com._th.sem.Zingmate.common.Auditable;
import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Represents a short-form vertical video clip (ZingMate "Zing Clips").
 *
 * Database tables created by Hibernate:
 *   clips            – main clip row
 *   clip_hashtags    – element-collection for hashtags
 *   clip_likes       – join table (user ↔ clip) for likes
 *   clip_saves       – join table (user ↔ clip) for saves/bookmarks
 */
@Data
@EqualsAndHashCode(callSuper = true)
@Entity
@Table(name = "clips")
public class Clip extends Auditable {

    @Id
    @Column(nullable = false, updatable = false)
    private String id = UUID.randomUUID().toString();

    /** Creator / uploader */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private Users user;

    @Column(length = 2000)
    private String caption;

    /** Relative URL returned by UserService.uploadFile()  e.g. "/Uploads/uuid_video.mp4" */
    @Column(nullable = false)
    private String videoUrl;

    /** Optional thumbnail — can be left null and the frontend picks a video poster frame */
    private String thumbnailUrl;

    /** Free-form category matching the frontend dropdown values */
    @Column(length = 100)
    private String category;

    /** Incremented on each GET of this clip's detail; never decremented */
    @Column(nullable = false)
    private long views = 0;

    // ─── Hashtags ────────────────────────────────────────────────────────────

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "clip_hashtags", joinColumns = @JoinColumn(name = "clip_id"))
    @Column(name = "hashtag")
    @Fetch(FetchMode.SUBSELECT)
    private Set<String> hashtags = new HashSet<>();

    // ─── Likes ───────────────────────────────────────────────────────────────

    /**
     * Many-to-many: users who liked this clip.
     * Stored in clip_likes(clip_id, user_id).
     */
    @ManyToMany(fetch = FetchType.LAZY)
    @Fetch(FetchMode.SUBSELECT)
    @JoinTable(
            name = "clip_likes",
            joinColumns = @JoinColumn(name = "clip_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id")
    )
    private Set<Users> likedBy = new HashSet<>();

    // ─── Saves / Bookmarks ───────────────────────────────────────────────────

    /**
     * Many-to-many: users who saved this clip.
     * Stored in clip_saves(clip_id, user_id).
     */
    @ManyToMany(fetch = FetchType.LAZY)
    @Fetch(FetchMode.SUBSELECT)
    @JoinTable(
            name = "clip_saves",
            joinColumns = @JoinColumn(name = "clip_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id")
    )
    private Set<Users> savedBy = new HashSet<>();

    // ─── Comments ────────────────────────────────────────────────────────────

    @OneToMany(mappedBy = "clip", cascade = CascadeType.ALL, orphanRemoval = true)
    @Fetch(FetchMode.SUBSELECT)
    private Set<ClipComment> comments = new HashSet<>();
}
