package com._th.sem.Zingmate.clips.service;

import com._th.sem.Zingmate.clips.dto.*;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Business logic contract for all Zing Clips operations.
 */
public interface ClipService {

    /**
     * Upload a new clip.  The video file (and optional thumbnail) are saved
     * via the existing UserService.uploadFile() mechanism.
     *
     * @param creator       Authenticated uploader
     * @param dto           Caption, category, hashtags
     * @param videoFile     Required video binary
     * @param thumbnailFile Optional thumbnail image binary
     * @return Fully mapped ClipResponseDto
     */
    ClipResponseDto createClip(Users creator, ClipRequestDto dto,
                               MultipartFile videoFile, MultipartFile thumbnailFile);

    /**
     * Paginated global feed — newest-first, optionally filtered by category.
     *
     * @param category null/blank → all categories
     * @param page     0-based page index
     * @param size     Page size (capped at 20 server-side)
     * @param viewer   The requesting user (used to compute isLiked/isSaved)
     */
    ClipFeedResponseDto getFeed(String category, int page, int size, Users viewer);

    /**
     * Fetch all clips uploaded by a specific user.
     */
    List<ClipResponseDto> getClipsByUser(String userId, Users viewer);

    /**
     * Fetch a single clip by ID, incrementing its view counter.
     */
    ClipResponseDto getClipById(String clipId, Users viewer);

    /**
     * Toggle like state for the viewer on the given clip.
     * If the viewer has already liked, it unlikes; otherwise it likes.
     *
     * @return Updated ClipResponseDto (new likes count + isLiked state)
     */
    ClipResponseDto toggleLike(String clipId, Users viewer);

    /**
     * Toggle save/bookmark state for the viewer on the given clip.
     *
     * @return Updated ClipResponseDto (new saves count + isSaved state)
     */
    ClipResponseDto toggleSave(String clipId, Users viewer);

    /**
     * Delete a clip. Only the creator or an ADMIN may delete it.
     */
    void deleteClip(String clipId, Users requester);

    // ─── Comments ─────────────────────────────────────────────────────────────

    /**
     * Post a new comment (or reply) on a clip.
     */
    ClipCommentResponseDto addComment(String clipId, ClipCommentRequestDto dto, Users author);

    /**
     * Get all top-level comments for a clip, each populated with its replies.
     */
    List<ClipCommentResponseDto> getComments(String clipId);

    /**
     * Delete a comment.  Only the comment author or an ADMIN may delete.
     */
    void deleteComment(String commentId, Users requester);
}
