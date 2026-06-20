package com._th.sem.Zingmate.post.dto;

import com._th.sem.Zingmate.post.entity.ReactionType;
import com._th.sem.Zingmate.post.entity.Visibility;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class PostResponseDto {
    private String id;
    private UserSummaryDto user;
    private String text;
    private String imageUrl;
    private String videoUrl;
    private String ago;
    private Visibility visibility;
    private PostResponseDto originalPost;
    private Map<ReactionType, Long> reactionCounts;
    private ReactionType myReaction;
    private Map<ReactionType, List<UserSummaryDto>> reactors;
    private List<CommentResponseDto> comments;
    private int commentCount;
    private int shareCount;
    private List<UserSummaryDto> taggedUsers; // Tagged users
    private List<String> hashtags; // Hashtags
}