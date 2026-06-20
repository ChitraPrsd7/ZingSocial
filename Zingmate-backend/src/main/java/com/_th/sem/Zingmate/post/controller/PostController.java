package com._th.sem.Zingmate.post.controller;

import com._th.sem.Zingmate.global.BaseController;
import com._th.sem.Zingmate.global.GlobalApiResponse;
import com._th.sem.Zingmate.post.dto.*;
import com._th.sem.Zingmate.post.service.PostService;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.post.entity.Comment;
import com._th.sem.Zingmate.post.repository.CommentRepository;
import com._th.sem.Zingmate.util.PostMapper;
import com.fasterxml.jackson.core.JsonParseException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

import static com._th.sem.Zingmate.post.messages.PostAPIConstants.*;

@Slf4j
@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController extends BaseController {
    private final PostService postService;
    private final CommentRepository commentRepository;
    private final PostMapper postMapper;
    private final ObjectMapper objectMapper;

    @Operation(summary = "Create a new post")
    @PostMapping(consumes = {"multipart/form-data"})
    public ResponseEntity<GlobalApiResponse> createPost(
            @RequestPart("data") String data,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            log.info("Received raw data: {}", data);
            if (data == null || !data.trim().startsWith("{")) {
                log.error("Invalid JSON format in data part: {}", data);
                return errorResponse(HttpStatus.BAD_REQUEST, "Invalid JSON format in data part", new IllegalArgumentException("Data must be a valid JSON object"));
            }
            PostRequestDto request = objectMapper.readValue(data, PostRequestDto.class);
            log.info("Deserialized PostRequestDto: {}", request);
            return successResponse(
                    postService.createPost(currentUser, request, image, video),
                    POST_CREATED_SUCCESS
            );
        } catch (JsonParseException e) {
            log.error("JSON parsing error: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to parse JSON data: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("Failed to create post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to create post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Update an existing post")
    @PutMapping(value = "/{id}", consumes = {"multipart/form-data"})
    public ResponseEntity<GlobalApiResponse> updatePost(
            @PathVariable String id,
            @RequestPart("data") String data,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            log.info("Received raw data for update: {}", data);
            if (data == null || !data.trim().startsWith("{")) {
                log.error("Invalid JSON format in data part: {}", data);
                return errorResponse(HttpStatus.BAD_REQUEST, "Invalid JSON format in data part", new IllegalArgumentException("Data must be a valid JSON object"));
            }
            PostRequestDto request = objectMapper.readValue(data, PostRequestDto.class);
            log.info("Deserialized PostRequestDto for update: {}", request);
            return successResponse(
                    postService.updatePost(id, currentUser, request, image, video),
                    POST_UPDATED_SUCCESS
            );
        } catch (JsonParseException e) {
            log.error("JSON parsing error: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to parse JSON data: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("Failed to update post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to update post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Delete a post")
    @DeleteMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> deletePost(@PathVariable String id, @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            postService.deletePost(id, currentUser);
            return successResponse(null, POST_DELETED_SUCCESS);
        } catch (Exception e) {
            log.error("Failed to delete post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to delete post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get post by ID")
    @GetMapping("/{id}")
    public ResponseEntity<GlobalApiResponse> getPost(@PathVariable String id, @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            return successResponse(
                    postService.getPost(id, currentUser),
                    POST_FETCHED_SUCCESS
            );
        } catch (Exception e) {
            log.error("Failed to fetch post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to fetch post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get user feed")
    @GetMapping("/feed")
    public ResponseEntity<GlobalApiResponse> getFeed(@AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            return successResponse(
                    postService.getFeed(currentUser),
                    FEED_FETCHED_SUCCESS
            );
        } catch (Exception e) {
            log.error("Failed to fetch feed: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to fetch feed: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get posts by user handle")
    @GetMapping("/user/{userHandle}")
    public ResponseEntity<GlobalApiResponse> getUserPosts(@PathVariable String userHandle, @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            return successResponse(
                    postService.getUserPosts(userHandle, currentUser),
                    USER_POSTS_FETCHED_SUCCESS
            );
        } catch (Exception e) {
            log.error("Failed to fetch user posts: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to fetch user posts: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Search posts by hashtag")
    @GetMapping("/hashtag/{hashtag}")
    public ResponseEntity<GlobalApiResponse> searchPostsByHashtag(@PathVariable String hashtag, @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            return successResponse(
                    postService.searchPostsByHashtag(hashtag, currentUser),
                    "Posts fetched by hashtag successfully"
            );
        } catch (Exception e) {
            log.error("Failed to fetch posts by hashtag: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to fetch posts by hashtag: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get pending tagged posts")
    @GetMapping("/tags/pending")
    public ResponseEntity<GlobalApiResponse> getPendingTags(@AuthenticationPrincipal Users currentUser) {
        if (currentUser == null) {
            return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
        }
        return successResponse(
                postService.getPendingTaggedPosts(currentUser),
                "Pending tagged posts fetched successfully"
        );
    }

    @Operation(summary = "Approve tag")
    @PostMapping("/tags/approve/{postId}")
    public ResponseEntity<GlobalApiResponse> approveTag(@PathVariable String postId, @AuthenticationPrincipal Users currentUser) {
        if (currentUser == null) {
            return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
        }
        postService.approveTag(postId, currentUser);
        return successResponse(null, "Tag approved successfully");
    }

    @Operation(summary = "Reject tag")
    @PostMapping("/tags/reject/{postId}")
    public ResponseEntity<GlobalApiResponse> rejectTag(@PathVariable String postId, @AuthenticationPrincipal Users currentUser) {
        if (currentUser == null) {
            return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
        }
        postService.rejectTag(postId, currentUser);
        return successResponse(null, "Tag rejected successfully");
    }

    @Operation(summary = "React to a post")
    @PostMapping("/{id}/react")
    public ResponseEntity<GlobalApiResponse> reactToPost(
            @PathVariable String id,
            @RequestBody ReactionRequestDto request,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            if (request.getType() == null) {
                postService.removeReaction(id, currentUser);
                PostResponseDto updatedPost = postService.getPost(id, currentUser);
                return successResponse(updatedPost, "Reaction removed successfully");
            } else {
                postService.reactToPost(id, request.getType(), currentUser);
                PostResponseDto updatedPost = postService.getPost(id, currentUser);
                return successResponse(updatedPost, "Reaction added or updated successfully");
            }
        } catch (Exception e) {
            log.error("Failed to react to post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to react to post: " + e.getMessage(), e);
        }
    }

    @PostMapping("/{id}/comment")
    public ResponseEntity<GlobalApiResponse> commentOnPost(
            @PathVariable String id,
            @Valid @RequestBody CommentRequestDto request,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            CommentResponseDto commentDto = postService.commentOnPost(
                    id,
                    request.getText(),
                    request.getParentCommentId(),
                    currentUser
            );
            return successResponse(commentDto, "Comment added successfully");
        } catch (Exception e) {
            log.error("Failed to comment on post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to comment on post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Edit a comment")
    @PutMapping("/comment/{commentId}")
    public ResponseEntity<GlobalApiResponse> editComment(
            @PathVariable String commentId,
            @Valid @RequestBody CommentRequestDto request,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            return successResponse(
                    postService.editComment(commentId, request.getText(), currentUser),
                    "Comment updated successfully"
            );
        } catch (Exception e) {
            log.error("Failed to edit comment: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to edit comment: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Delete a comment")
    @DeleteMapping("/comment/{commentId}")
    public ResponseEntity<GlobalApiResponse> deleteComment(@PathVariable String commentId, @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            postService.deleteComment(commentId, currentUser);
            return successResponse(null, "Comment deleted successfully");
        } catch (Exception e) {
            log.error("Failed to delete comment: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to delete comment: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Share a post")
    @PostMapping(value = "/{id}/share", consumes = {"multipart/form-data"})
    public ResponseEntity<GlobalApiResponse> sharePost(
            @PathVariable String id,
            @RequestPart("data") String data,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            log.info("Received raw data for share: {}", data);
            if (data == null || !data.trim().startsWith("{")) {
                log.error("Invalid JSON format in data part: {}", data);
                return errorResponse(HttpStatus.BAD_REQUEST, "Invalid JSON format in data part", new IllegalArgumentException("Data must be a valid JSON object"));
            }
            PostRequestDto request = objectMapper.readValue(data, PostRequestDto.class);
            log.info("Deserialized PostRequestDto for share: {}", request);
            return successResponse(
                    postService.sharePost(id, request, image, video, currentUser),
                    POST_SHARED_SUCCESS
            );
        } catch (JsonParseException e) {
            log.error("JSON parsing error: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to parse JSON data: " + e.getMessage(), e);
        } catch (Exception e) {
            log.error("Failed to share post: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to share post: " + e.getMessage(), e);
        }
    }

    @Operation(summary = "Get replies for a comment")
    @GetMapping("/comment/{commentId}/replies")
    public ResponseEntity<GlobalApiResponse> getCommentReplies(
            @PathVariable String commentId,
            @AuthenticationPrincipal Users currentUser) {
        try {
            if (currentUser == null) {
                return errorResponse(HttpStatus.UNAUTHORIZED, "No authenticated user found", null);
            }
            List<Comment> replies = commentRepository.findByParentCommentId(commentId);
            List<CommentResponseDto> replyDtos = replies.stream()
                    .map(c -> postMapper.toCommentDto(c, currentUser, true))
                    .collect(Collectors.toList());
            return successResponse(replyDtos, "Replies fetched successfully");
        } catch (Exception e) {
            log.error("Failed to fetch replies: {}", e.getMessage(), e);
            return errorResponse(HttpStatus.BAD_REQUEST, "Failed to fetch replies: " + e.getMessage(), e);
        }
    }
}