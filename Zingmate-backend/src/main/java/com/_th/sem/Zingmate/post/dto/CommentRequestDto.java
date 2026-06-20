package com._th.sem.Zingmate.post.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CommentRequestDto {

    @NotBlank(message = "Comment text cannot be empty")
    @Size(max = 1000, message = "Comment cannot exceed 1000 characters")
    private String text;

    private String parentCommentId; // Optional, for replies
}