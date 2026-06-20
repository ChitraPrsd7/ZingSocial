package com._th.sem.Zingmate.post.dto;

import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import lombok.Data;

import java.util.List;

@Data
public class CommentResponseDto {
    private String id;
    private UserSummaryDto user;
    private String text;
    private String ago;
    private String parentCommentId;  // For replies
    private List<CommentResponseDto> replies;  // Nested replies
    private boolean edited;
}