package com._th.sem.Zingmate.util;

import com._th.sem.Zingmate.friendship.service.FriendshipService;
import com._th.sem.Zingmate.post.dto.CommentResponseDto;
import com._th.sem.Zingmate.post.dto.PostResponseDto;
import com._th.sem.Zingmate.post.entity.Comment;
import com._th.sem.Zingmate.post.entity.Post;
import com._th.sem.Zingmate.post.entity.Reaction;
import com._th.sem.Zingmate.post.entity.ReactionType;
import com._th.sem.Zingmate.post.repository.CommentRepository;
import com._th.sem.Zingmate.post.repository.PostRepository;
import com._th.sem.Zingmate.post.repository.ReactionRepository;
import com._th.sem.Zingmate.user.dto.UserSummaryDto;
import com._th.sem.Zingmate.user.entity.Users;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class PostMapper {

    private final FriendshipService friendshipService;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final ReactionRepository reactionRepository;

    public PostResponseDto toResponseDto(Post post, Users currentUser) {
        if (currentUser == null) {
            throw new IllegalArgumentException("Authenticated user is required");
        }

        PostResponseDto dto = new PostResponseDto();
        dto.setId(post.getId());
        dto.setUser(friendshipService.mapToSummaryWithLastSeen(post.getUser(), currentUser));
        dto.setText(post.getText());
        dto.setImageUrl(post.getImageUrl());
        dto.setVideoUrl(post.getVideoUrl());
        dto.setAgo(calculateTimeAgo(post.getCreatedDate()));
        dto.setVisibility(post.getVisibility());

        // Original post mapping
        if (post.getOriginalPost() != null) {
            dto.setOriginalPost(toResponseDto(post.getOriginalPost(), currentUser));
        }

        // Reaction counts
        Map<ReactionType, Long> reactionCounts = post.getReactions().stream()
                .collect(Collectors.groupingBy(Reaction::getType, Collectors.counting()));
        dto.setReactionCounts(reactionCounts);

        // Current user's reaction
        dto.setMyReaction(post.getReactions().stream()
                .filter(r -> r.getUser().getId().equals(currentUser.getId()))
                .map(Reaction::getType)
                .findFirst()
                .orElse(null));

        // Reactors by type
        Map<ReactionType, List<UserSummaryDto>> reactors = new EnumMap<>(ReactionType.class);
        for (ReactionType type : ReactionType.values()) {
            List<Users> users = reactionRepository.findUsersByPostAndType(post, type);
            reactors.put(type, users.stream()
                    .map(u -> friendshipService.mapToSummaryWithLastSeen(u, currentUser))
                    .collect(Collectors.toList()));
        }
        dto.setReactors(reactors);

        // Top-level comments (with replies fetched)
        List<Comment> topLevelComments = commentRepository.findByPostIdAndParentCommentIsNull(post.getId());
        dto.setComments(topLevelComments.stream()
                .map(c -> toCommentDto(c, currentUser, true)) // Fetch replies recursively
                .collect(Collectors.toList()));

        dto.setCommentCount(countComments(post.getId()));
        dto.setShareCount((int) postRepository.countByOriginalPost(post));

        // Tagged users mapping
        dto.setTaggedUsers(post.getTaggedUsers().stream()
                .map(u -> friendshipService.mapToSummaryWithLastSeen(u, currentUser))
                .collect(Collectors.toList()));

        // Hashtags mapping: Set<String> to List<String>
        dto.setHashtags(post.getHashtags() != null
                ? post.getHashtags().stream().toList()
                : List.of());

        return dto;
    }

    public CommentResponseDto toCommentDto(Comment comment, Users currentUser, boolean fetchReplies) {
        CommentResponseDto dto = new CommentResponseDto();

        // User info
        dto.setUser(toUserSummaryDto(comment.getUser()));

        // Comment details
        dto.setId(comment.getId());
        dto.setText(comment.getText());
        dto.setAgo(calculateTimeAgo(comment.getCreatedDate()));
        dto.setParentCommentId(comment.getParentComment() != null ? comment.getParentComment().getId() : null);
        dto.setEdited(comment.getUpdatedDate() != null);

        // Replies
        if (fetchReplies && comment.getReplies() != null) {
            List<CommentResponseDto> replies = comment.getReplies().stream()
                    .map(reply -> toCommentDto(reply, currentUser, true))
                    .collect(Collectors.toList());
            dto.setReplies(replies);
        } else {
            dto.setReplies(Collections.emptyList());
        }

        return dto;
    }

    // Map Users to UserSummaryDto
    private UserSummaryDto toUserSummaryDto(Users user) {
        UserSummaryDto dto = new UserSummaryDto();
        dto.setId(user.getId());
        dto.setUserHandle(user.getUserHandle());

        // Generate display name from firstName + lastName
        String displayName = (user.getFirstName() != null ? user.getFirstName() : "") +
                (user.getLastName() != null ? " " + user.getLastName() : "");
        dto.setDisplayName(displayName.trim());

        dto.setProfilePicture(user.getProfilePicture());
        return dto;
    }


    private int countComments(String postId) {
        List<Comment> topLevelComments = commentRepository.findByPostIdAndParentCommentIsNull(postId);
        return topLevelComments.stream()
                .mapToInt(c -> 1 + countReplies(c.getId()))
                .sum();
    }

    private int countReplies(String commentId) {
        List<Comment> replies = commentRepository.findByParentCommentId(commentId);
        return replies.size() + replies.stream()
                .mapToInt(c -> countReplies(c.getId()))
                .sum();
    }

    private String calculateTimeAgo(LocalDateTime createdAt) {
        if (createdAt == null) return "Unknown";

        Duration duration = Duration.between(createdAt, LocalDateTime.now());
        if (duration.toMinutes() < 1) return "Just now";
        else if (duration.toMinutes() < 60) return duration.toMinutes() + " minutes ago";
        else if (duration.toHours() < 24) return duration.toHours() + " hours ago";
        else if (duration.toDays() < 7) return duration.toDays() + " days ago";
        else return (duration.toDays() / 7) + " weeks ago";
    }

}