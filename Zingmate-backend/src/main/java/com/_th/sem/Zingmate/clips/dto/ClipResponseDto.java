package com._th.sem.Zingmate.clips.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Response payload sent back for a single Clip.
 *
 * "isLiked" and "isSaved" are computed per requesting user in ClipServiceImpl.
 */
@Data
public class ClipResponseDto {

    private String id;

    // ─── Creator ─────────────────────────────────────────────────────────────
    private String creatorId;
    private String creatorHandle;
    private String creatorDisplayName;
    private String creatorProfilePicture;

    // ─── Media ───────────────────────────────────────────────────────────────
    /** Fully resolved URL accessible from the browser */
    private String videoUrl;
    private String thumbnailUrl;

    // ─── Metadata ────────────────────────────────────────────────────────────
    private String caption;
    private String category;
    private Set<String> hashtags;

    // ─── Stats ───────────────────────────────────────────────────────────────
    private long likes;
    private long commentCount;
    private long saves;
    private long views;

    // ─── Viewer-specific state ───────────────────────────────────────────────
    private boolean isLiked;
    private boolean isSaved;

    // ─── Timestamp ───────────────────────────────────────────────────────────
    private LocalDateTime createdDate;
    /** Human-readable "2 hours ago" string */
    private String ago;
}
