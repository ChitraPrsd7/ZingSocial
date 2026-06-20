package com._th.sem.Zingmate.post.service;

import com._th.sem.Zingmate.post.dto.CommentResponseDto;
import com._th.sem.Zingmate.post.dto.PostRequestDto;
import com._th.sem.Zingmate.post.dto.PostResponseDto;
import com._th.sem.Zingmate.post.entity.ReactionType;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface PostService {
    PostResponseDto createPost(Users currentUser, PostRequestDto request,
                               MultipartFile image, MultipartFile video);
    PostResponseDto updatePost(String postId, Users currentUser, PostRequestDto request,
                               MultipartFile image, MultipartFile video);
    void deletePost(String postId, Users currentUser);
    PostResponseDto getPost(String postId, Users currentUser);
    List<PostResponseDto> getFeed(Users currentUser);
    List<PostResponseDto> getUserPosts(String userHandle, Users currentUser);
    void reactToPost(String postId, ReactionType type, Users currentUser);
    void removeReaction(String postId, Users currentUser);
    CommentResponseDto commentOnPost(String postId, String text, String parentCommentId, Users currentUser);
    CommentResponseDto editComment(String commentId, String text, Users currentUser);
    void deleteComment(String commentId, Users currentUser);
    PostResponseDto sharePost(String postId, PostRequestDto request,
                              MultipartFile image, MultipartFile video, Users currentUser);
    List<PostResponseDto> searchPostsByHashtag(String hashtag, Users currentUser);
    List<PostResponseDto> getPendingTaggedPosts(Users currentUser);
    void approveTag(String postId, Users user);
    void rejectTag(String postId, Users user);
}