package com._th.sem.Zingmate.clips.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Response payload for a single Clip comment (or reply).
 */
@Data
public class ClipCommentResponseDto {

    private String id;

    // ─── Author ───────────────────────────────────────────────────────────────
    private String authorId;
    private String authorHandle;
    private String authorDisplayName;
    private String authorProfilePicture;

    // ─── Content ─────────────────────────────────────────────────────────────
    private String text;

    // ─── Threading ───────────────────────────────────────────────────────────
    private String parentCommentId;
    /** Populated for top-level comments; empty list for replies */
    private List<ClipCommentResponseDto> replies;

    // ─── Timestamps ──────────────────────────────────────────────────────────
    private LocalDateTime createdDate;
    private String ago;
}
