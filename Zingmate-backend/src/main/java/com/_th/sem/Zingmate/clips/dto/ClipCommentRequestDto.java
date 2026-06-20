package com._th.sem.Zingmate.clips.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Request body for adding a comment to a clip.
 *
 * JSON example:
 * { "text": "Great clip!", "parentCommentId": null }
 */
@Data
public class ClipCommentRequestDto {

    @NotBlank(message = "Comment text is required")
    @Size(max = 1000, message = "Comment must be at most 1000 characters")
    private String text;

    /**
     * Optional – if set, this comment is stored as a reply to the referenced comment.
     * Leave null for top-level comments.
     */
    private String parentCommentId;
}
