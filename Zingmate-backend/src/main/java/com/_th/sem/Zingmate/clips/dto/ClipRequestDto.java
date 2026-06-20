package com._th.sem.Zingmate.clips.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.Set;

/**
 * Request body sent when uploading a new Clip.
 *
 * The actual video file arrives as a separate multipart/form-data part
 * named "video".  The optional thumbnail arrives as "thumbnail".
 *
 * Example JSON (serialised as the "data" part):
 * {
 *   "caption": "Morning run in the park 🏃",
 *   "category": "Fitness",
 *   "hashtags": ["#fitness", "#morning", "#run"]
 * }
 */
@Data
public class ClipRequestDto {

    @NotBlank(message = "Caption is required")
    @Size(max = 2000, message = "Caption must be at most 2000 characters")
    private String caption;

    @NotBlank(message = "Category is required")
    private String category;

    private Set<String> hashtags;
}
