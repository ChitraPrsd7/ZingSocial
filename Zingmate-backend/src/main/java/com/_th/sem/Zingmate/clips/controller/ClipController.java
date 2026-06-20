package com._th.sem.Zingmate.clips.controller;

import com._th.sem.Zingmate.clips.dto.*;
import com._th.sem.Zingmate.clips.service.ClipService;
import com._th.sem.Zingmate.global.BaseController;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import com._th.sem.Zingmate.user.entity.Users;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * REST controller for all Zing Clips operations.
 *
 * Base path: /api/clips
 *
 * ──────────────────────────────────────────────────────────────────────────
 *  Endpoint Summary
 * ──────────────────────────────────────────────────────────────────────────
 *  POST   /api/clips                        Upload a new clip
 *  GET    /api/clips                        Paginated feed (optional ?category=)
 *  GET    /api/clips/{id}                   Single clip (increments views)
 *  GET    /api/clips/user/{userId}          All clips by a user
 *  POST   /api/clips/{id}/like              Toggle like
 *  POST   /api/clips/{id}/save             Toggle save / bookmark
 *  DELETE /api/clips/{id}                   Delete a clip (owner or admin)
 *  POST   /api/clips/{id}/comments          Post a comment
 *  GET    /api/clips/{id}/comments          Get comments + replies
 *  DELETE /api/clips/comments/{commentId}   Delete a comment (author or admin)
 * ──────────────────────────────────────────────────────────────────────────
 */
@Slf4j
@RestController
@RequestMapping("/api/clips")
@RequiredArgsConstructor
@Tag(name = "Zing Clips", description = "Short-form video clips — upload, feed, likes, saves, and comments")
public class ClipController extends BaseController {

    private final ClipService clipService;
    private final ObjectMapper objectMapper;

    // ─── Upload ──────────────────────────────────────────────────────────────

    @Operation(summary = "Upload a new clip (multipart/form-data)")
    @PostMapping(consumes = "multipart/form-data")
    public ResponseEntity<GlobalApiResponse> createClip(
            @RequestPart("data") String data,
            @RequestPart("video") MultipartFile videoFile,
            @RequestPart(value = "thumbnail", required = false) MultipartFile thumbnailFile,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            ClipRequestDto dto = objectMapper.readValue(data, ClipRequestDto.class);
            ClipResponseDto created = clipService.createClip(currentUser, dto, videoFile, thumbnailFile);
            return successResponse(created, "Clip uploaded successfully", HttpStatus.CREATED);
        } catch (Exception e) {
            log.error("Failed to create clip: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to upload clip: " + e.getMessage(), e);
        }
    }

    // ─── Feed ────────────────────────────────────────────────────────────────

    @Operation(summary = "Get paginated clip feed (optional category filter)")
    @GetMapping
    public ResponseEntity<GlobalApiResponse> getFeed(
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            ClipFeedResponseDto feed = clipService.getFeed(category, page, size, currentUser);
            return successResponse(feed);
        } catch (Exception e) {
            log.error("Failed to fetch clip feed: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to fetch feed", e);
        }
    }

    // ─── Single Clip ─────────────────────────────────────────────────────────

    @Operation(summary = "Get a single clip by ID (increments view count)")
    @GetMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> getClip(
            @PathVariable String id,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            return successResponse(clipService.getClipById(id, currentUser));
        } catch (Exception e) {
            log.error("Failed to fetch clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.NOT_FOUND, "Clip not found", e);
        }
    }

    // ─── Clips By User ───────────────────────────────────────────────────────

    @Operation(summary = "Get all clips uploaded by a specific user")
    @GetMapping("/user/{userId}")
    public ResponseEntity<GlobalApiResponse> getClipsByUser(
            @PathVariable String userId,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            List<ClipResponseDto> clips = clipService.getClipsByUser(userId, currentUser);
            return successResponse(clips);
        } catch (Exception e) {
            log.error("Failed to fetch clips for user [{}]: {}", userId, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to fetch user clips", e);
        }
    }

    // ─── Like Toggle ─────────────────────────────────────────────────────────

    @Operation(summary = "Toggle like on a clip")
    @PostMapping("/{id}/like")
    public ResponseEntity<GlobalApiResponse> toggleLike(
            @PathVariable String id,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            return successResponse(clipService.toggleLike(id, currentUser), "Like toggled");
        } catch (Exception e) {
            log.error("Failed to toggle like on clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to toggle like", e);
        }
    }

    // ─── Save Toggle ─────────────────────────────────────────────────────────

    @Operation(summary = "Toggle save / bookmark on a clip")
    @PostMapping("/{id}/save")
    public ResponseEntity<GlobalApiResponse> toggleSave(
            @PathVariable String id,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            return successResponse(clipService.toggleSave(id, currentUser), "Save toggled");
        } catch (Exception e) {
            log.error("Failed to toggle save on clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to toggle save", e);
        }
    }

    // ─── Delete Clip ─────────────────────────────────────────────────────────

    @Operation(summary = "Delete a clip (only owner or admin)")
    @DeleteMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> deleteClip(
            @PathVariable String id,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            clipService.deleteClip(id, currentUser);
            return successResponse(null, "Clip deleted successfully");
        } catch (SecurityException e) {
            return errorResponse(HttpStatus.FORBIDDEN, e.getMessage(), e);
        } catch (Exception e) {
            log.error("Failed to delete clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to delete clip", e);
        }
    }

    // ─── Comments ────────────────────────────────────────────────────────────

    @Operation(summary = "Post a comment on a clip")
    @PostMapping("/{id}/comments")
    public ResponseEntity<GlobalApiResponse> addComment(
            @PathVariable String id,
            @Valid @RequestBody ClipCommentRequestDto dto,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            ClipCommentResponseDto comment = clipService.addComment(id, dto, currentUser);
            return successResponse(comment, "Comment added", HttpStatus.CREATED);
        } catch (Exception e) {
            log.error("Failed to add comment on clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to add comment: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get all comments (with nested replies) for a clip")
    @GetMapping("/{id}/comments")
    public ResponseEntity<GlobalApiResponse> getComments(
            @PathVariable String id,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            return successResponse(clipService.getComments(id));
        } catch (Exception e) {
            log.error("Failed to get comments for clip [{}]: {}", id, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to fetch comments", e);
        }
    }

    @Operation(summary = "Delete a comment (author or admin only)")
    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<GlobalApiResponse> deleteComment(
            @PathVariable String commentId,
            @AuthenticationPrincipal Users currentUser) {

        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "Authentication required", new SecurityException("No user"));
            }
            clipService.deleteComment(commentId, currentUser);
            return successResponse(null, "Comment deleted");
        } catch (SecurityException e) {
            return errorResponse(HttpStatus.FORBIDDEN, e.getMessage(), e);
        } catch (Exception e) {
            log.error("Failed to delete comment [{}]: {}", commentId, e.getMessage(), e);
            return errorResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to delete comment", e);
        }
    }
}
