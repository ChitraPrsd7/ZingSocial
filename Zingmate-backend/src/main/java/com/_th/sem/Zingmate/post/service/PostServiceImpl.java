package com._th.sem.Zingmate.post.service;

import com._th.sem.Zingmate.friendship.service.FriendshipService;
import com._th.sem.Zingmate.post.dto.CommentResponseDto;
import com._th.sem.Zingmate.post.dto.PostRequestDto;
import com._th.sem.Zingmate.post.dto.PostResponseDto;
import com._th.sem.Zingmate.post.entity.Comment;
import com._th.sem.Zingmate.post.entity.Post;
import com._th.sem.Zingmate.post.entity.Reaction;
import com._th.sem.Zingmate.post.entity.ReactionType;
import com._th.sem.Zingmate.post.entity.TagApproval;
import com._th.sem.Zingmate.post.entity.TagApproval.TagStatus;
import com._th.sem.Zingmate.post.repository.CommentRepository;
import com._th.sem.Zingmate.post.repository.PostRepository;
import com._th.sem.Zingmate.post.repository.ReactionRepository;
import com._th.sem.Zingmate.post.repository.TagApprovalRepository;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.service.UserService;
import com._th.sem.Zingmate.util.PostMapper;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;
    private final ReactionRepository reactionRepository;
    private final CommentRepository commentRepository;
    private final TagApprovalRepository tagApprovalRepository;
    private final UserService userService;
    private final FriendshipService friendshipService;
    private final PostMapper postMapper;

    @Override
    @Transactional
    public PostResponseDto createPost(Users currentUser, PostRequestDto request,
                                      MultipartFile image, MultipartFile video) {
        validateUser(currentUser);

        log.info("Creating post for user: {}", currentUser.getId());

        Post post = new Post();
        post.setUser(currentUser);
        post.setText(request.getText());
        post.setVisibility(request.getVisibility());

        if (request.getOriginalPostId() != null) {
            Post original = findPostById(request.getOriginalPostId());
            post.setOriginalPost(original);
        }

        if (request.getTaggedUserHandles() != null && !request.getTaggedUserHandles().isEmpty()) {
            Set<Users> taggedUsers = request.getTaggedUserHandles().stream()
                    .map(userService::getUserByUserHandle)
                    .collect(Collectors.toSet());
            post.setTaggedUsers(taggedUsers);
        }

        if (request.getHashtags() != null && !request.getHashtags().isEmpty()) {
            post.setHashtags(new HashSet<>(request.getHashtags()));
        }

        uploadMediaFiles(post, image, video);

        Post savedPost = postRepository.save(post);

        for (Users u : savedPost.getTaggedUsers()) {
            if (!currentUser.equals(u)) {
                TagApproval ta = new TagApproval();
                ta.setPost(savedPost);
                ta.setTaggedUser(u);
                tagApprovalRepository.save(ta);
            }
        }

        return postMapper.toResponseDto(savedPost, currentUser);
    }

    @Override
    @Transactional
    public PostResponseDto updatePost(String postId, Users currentUser, PostRequestDto request,
                                      MultipartFile image, MultipartFile video) {
        validateUser(currentUser);

        log.info("Updating post: {} by user: {}", postId, currentUser.getId());

        Post post = findPostById(postId);
        validateOwnership(post, currentUser);

        if (request.getText() != null) post.setText(request.getText());
        if (request.getVisibility() != null) post.setVisibility(request.getVisibility());

        Set<Users> oldTagged = new HashSet<>(post.getTaggedUsers());
        if (request.getTaggedUserHandles() != null) {
            Set<Users> taggedUsers = request.getTaggedUserHandles().stream()
                    .map(userService::getUserByUserHandle)
                    .collect(Collectors.toSet());
            post.setTaggedUsers(taggedUsers);

            oldTagged.stream()
                    .filter(u -> !taggedUsers.contains(u))
                    .forEach(u -> {
                        Optional<TagApproval> ta = tagApprovalRepository.findByPostAndTaggedUser(post, u);
                        ta.ifPresent(tagApprovalRepository::delete);
                    });

            taggedUsers.stream()
                    .filter(u -> !oldTagged.contains(u) && !currentUser.equals(u))
                    .forEach(u -> {
                        TagApproval ta = new TagApproval();
                        ta.setPost(post);
                        ta.setTaggedUser(u);
                        tagApprovalRepository.save(ta);
                    });
        }

        if (request.getHashtags() != null) {
            post.setHashtags(new HashSet<>(request.getHashtags()));
        }

        uploadMediaFiles(post, image, video);

        Post updatedPost = postRepository.save(post);
        return postMapper.toResponseDto(updatedPost, currentUser);
    }

    @Override
    @Transactional
    public void deletePost(String postId, Users currentUser) {
        validateUser(currentUser);

        log.info("Deleting post: {} by user: {}", postId, currentUser.getId());

        Post post = findPostById(postId);
        validateOwnership(post, currentUser);

        List<TagApproval> tagApprovals = tagApprovalRepository.findByPost(post);
        tagApprovalRepository.deleteAll(tagApprovals);

        postRepository.delete(post);
    }

    @Override
    @Transactional(readOnly = true)
    public PostResponseDto getPost(String postId, Users currentUser) {
        validateUser(currentUser);

        Post post = findPostById(postId);

        boolean isSelf = currentUser.getId().equals(post.getUser().getId());

        // SELF: Always allow
        if (!isSelf) {
            // Only check lock + friendship if NOT self
            if (post.getUser().isProfileLocked() && !friendshipService.isFriends(currentUser, post.getUser())) {
                throw new SecurityException("You don't have permission to view this post");
            }
            validatePostVisibility(post, currentUser);
        }

        return postMapper.toResponseDto(post, currentUser);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponseDto> getFeed(Users currentUser) {
        validateUser(currentUser);

        log.info("Fetching feed for user: {}", currentUser.getId());

        List<Users> friends = friendshipService.getFriendList(currentUser);
        List<Post> posts = postRepository.findFeedPosts(currentUser, friends);

        return posts.stream()
                .filter(post -> canViewInFeed(post, currentUser))
                .map(post -> postMapper.toResponseDto(post, currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponseDto> getUserPosts(String userHandle, Users currentUser) {
        validateUser(currentUser);

        log.info("Fetching posts for user: {}", userHandle);

        Users user = userService.getUserByUserHandle(userHandle);

        if (friendshipService.isBlockedBy(currentUser, user) || friendshipService.isBlockedBy(user, currentUser)) {
            throw new SecurityException("Access denied");
        }

        List<Post> posts = postRepository.findByUserOrApprovedTaggedOrderByCreatedDateDesc(user);

        boolean isSelf = currentUser.getId().equals(user.getId());
        boolean isFriend = friendshipService.isFriends(user, currentUser);

        return posts.stream()
                .filter(post -> canViewOnProfile(post, currentUser, isSelf, isFriend))
                .map(post -> postMapper.toResponseDto(post, currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void reactToPost(String postId, ReactionType type, Users currentUser) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));

        validatePostVisibility(post, currentUser);

        Optional<Reaction> existingReaction = reactionRepository.findByPostAndUser(post, currentUser);

        if (existingReaction.isPresent()) {
            Reaction reaction = existingReaction.get();
            if (reaction.getType() == type) {
                reactionRepository.delete(reaction);
            } else {
                reaction.setType(type);
                reactionRepository.save(reaction);
            }
        } else {
            Reaction newReaction = new Reaction();
            newReaction.setPost(post);
            newReaction.setUser(currentUser);
            newReaction.setType(type);
            reactionRepository.save(newReaction);
        }
    }

    @Override
    @Transactional
    public void removeReaction(String postId, Users currentUser) {
        validateUser(currentUser);

        log.info("User: {} removing reaction from post: {}", currentUser.getId(), postId);

        Post post = findPostById(postId);
        validatePostVisibility(post, currentUser);

        reactionRepository.deleteByPostAndUser(post, currentUser);
    }

    @Override
    @Transactional
    public CommentResponseDto commentOnPost(String postId, String text, String parentCommentId, Users currentUser) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));

        validatePostVisibility(post, currentUser);

        Comment comment = new Comment();
        comment.setPost(post);
        comment.setUser(currentUser);
        comment.setText(text);

        if (parentCommentId != null && !parentCommentId.isEmpty()) {
            Comment parent = commentRepository.findById(parentCommentId)
                    .orElseThrow(() -> new RuntimeException("Parent comment not found"));
            comment.setParentComment(parent);
            commentRepository.save(comment);
        } else {
            commentRepository.save(comment);
        }

        return postMapper.toCommentDto(comment, currentUser, true);
    }

    @Override
    @Transactional
    public CommentResponseDto editComment(String commentId, String text, Users currentUser) {
        validateUser(currentUser);

        log.info("User: {} editing comment: {}", currentUser.getId(), commentId);

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new EntityNotFoundException("Comment not found: " + commentId));

        if (!comment.getUser().getId().equals(currentUser.getId())) {
            throw new SecurityException("You don't have permission to edit this comment");
        }

        comment.setText(text);
        Comment updatedComment = commentRepository.save(comment);
        return postMapper.toCommentDto(updatedComment, currentUser, true);
    }

    @Override
    @Transactional
    public void deleteComment(String commentId, Users currentUser) {
        validateUser(currentUser);

        log.info("User: {} deleting comment: {}", currentUser.getId(), commentId);

        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new EntityNotFoundException("Comment not found: " + commentId));

        if (!comment.getUser().getId().equals(currentUser.getId())) {
            throw new SecurityException("You don't have permission to delete this comment");
        }

        commentRepository.delete(comment);
    }

    @Override
    @Transactional
    public PostResponseDto sharePost(String postId, PostRequestDto request,
                                     MultipartFile image, MultipartFile video, Users currentUser) {
        validateUser(currentUser);

        log.info("User: {} sharing post: {}", currentUser.getId(), postId);

        Post original = findPostById(postId);
        validatePostVisibility(original, currentUser);

        Post shared = new Post();
        shared.setUser(currentUser);
        shared.setText(request.getText());
        shared.setVisibility(request.getVisibility());
        shared.setOriginalPost(original);

        if (request.getTaggedUserHandles() != null && !request.getTaggedUserHandles().isEmpty()) {
            Set<Users> taggedUsers = request.getTaggedUserHandles().stream()
                    .map(userService::getUserByUserHandle)
                    .collect(Collectors.toSet());
            shared.setTaggedUsers(taggedUsers);
        }

        if (request.getHashtags() != null && !request.getHashtags().isEmpty()) {
            shared.setHashtags(new HashSet<>(request.getHashtags()));
        }

        uploadMediaFiles(shared, image, video);
        Post savedShared = postRepository.save(shared);

        for (Users u : savedShared.getTaggedUsers()) {
            if (!currentUser.equals(u)) {
                TagApproval ta = new TagApproval();
                ta.setPost(savedShared);
                ta.setTaggedUser(u);
                tagApprovalRepository.save(ta);
            }
        }

        return postMapper.toResponseDto(savedShared, currentUser);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponseDto> searchPostsByHashtag(String hashtag, Users currentUser) {
        validateUser(currentUser);

        List<Post> posts = postRepository.findByHashtag(hashtag);
        return posts.stream()
                .filter(post -> canViewInFeed(post, currentUser))
                .map(post -> postMapper.toResponseDto(post, currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponseDto> getPendingTaggedPosts(Users currentUser) {
        validateUser(currentUser);

        List<TagApproval> pendings = tagApprovalRepository.findByTaggedUserAndStatus(currentUser, TagStatus.PENDING);
        List<Post> posts = pendings.stream().map(TagApproval::getPost).collect(Collectors.toList());

        return posts.stream()
                .filter(post -> canViewInFeed(post, currentUser))
                .map(post -> postMapper.toResponseDto(post, currentUser))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void approveTag(String postId, Users user) {
        Post post = findPostById(postId);
        Optional<TagApproval> taOpt = tagApprovalRepository.findByPostAndTaggedUser(post, user);
        taOpt.ifPresent(ta -> {
            if (ta.getStatus() == TagStatus.PENDING) {
                ta.setStatus(TagStatus.APPROVED);
                tagApprovalRepository.save(ta);
            }
        });
    }

    @Override
    @Transactional
    public void rejectTag(String postId, Users user) {
        Post post = findPostById(postId);
        Optional<TagApproval> taOpt = tagApprovalRepository.findByPostAndTaggedUser(post, user);
        taOpt.ifPresent(ta -> {
            if (ta.getStatus() == TagStatus.PENDING) {
                ta.setStatus(TagStatus.REJECTED);
                tagApprovalRepository.save(ta);
                post.getTaggedUsers().remove(user);
                postRepository.save(post);
            }
        });
    }

    // ------------------- Visibility Logic -------------------

    private boolean canViewInFeed(Post post, Users currentUser) {
        boolean isSelf = currentUser.getId().equals(post.getUser().getId());

        // SELF: Always allow
        if (isSelf) {
            return true;
        }

        // BLOCKED: Deny
        if (friendshipService.isBlockedBy(currentUser, post.getUser()) ||
                friendshipService.isBlockedBy(post.getUser(), currentUser)) {
            return false;
        }

        // PROFILE LOCKED + NOT FRIEND → BLOCK
        if (post.getUser().isProfileLocked() && !friendshipService.isFriends(currentUser, post.getUser())) {
            return false;
        }

        boolean isFriend = friendshipService.isFriends(currentUser, post.getUser());
        boolean isTaggedAndApproved = post.getTaggedUsers().stream()
                .anyMatch(u -> u.getId().equals(currentUser.getId()) &&
                        tagApprovalRepository.findByPostAndTaggedUser(post, currentUser)
                                .map(ta -> ta.getStatus() == TagStatus.APPROVED)
                                .orElse(false));
        boolean hasCommented = commentRepository.findByPostIdAndParentCommentIsNull(post.getId())
                .stream().anyMatch(c -> c.getUser().getId().equals(currentUser.getId()));
        boolean hasReacted = reactionRepository.findByPostAndUser(post, currentUser).isPresent();
        boolean hasMutualFriends = friendshipService.getMutualFriendsCount(currentUser, post.getUser()) > 0;

        boolean hasConnection = isFriend || isTaggedAndApproved || hasCommented || hasReacted || hasMutualFriends;

        return switch (post.getVisibility()) {
            case PUBLIC -> hasConnection;
            case FRIENDS -> isFriend || isTaggedAndApproved;
            case PRIVATE -> false; // Only self can see
        };
    }

    private boolean canViewOnProfile(Post post, Users currentUser, boolean isSelf, boolean isFriend) {
        // SELF: Always allow
        if (isSelf) {
            return true;
        }

        // BLOCKED: Deny
        if (friendshipService.isBlockedBy(currentUser, post.getUser()) ||
                friendshipService.isBlockedBy(post.getUser(), currentUser)) {
            return false;
        }

        // PROFILE LOCKED + NOT FRIEND → BLOCK
        if (post.getUser().isProfileLocked() && !isFriend) {
            return false;
        }

        boolean isTaggedAndApproved = post.getTaggedUsers().stream()
                .anyMatch(u -> u.getId().equals(currentUser.getId()) &&
                        tagApprovalRepository.findByPostAndTaggedUser(post, currentUser)
                                .map(ta -> ta.getStatus() == TagStatus.APPROVED)
                                .orElse(false));

        return switch (post.getVisibility()) {
            case PUBLIC -> true;
            case FRIENDS -> isFriend || isTaggedAndApproved;
            case PRIVATE -> false; // Only self can see
        };
    }

    private void validatePostVisibility(Post post, Users currentUser) {
        boolean isSelf = currentUser.getId().equals(post.getUser().getId());

        if (isSelf) {
            return; // Self can always view
        }

        if (!canViewInFeed(post, currentUser) && !canViewOnProfile(post, currentUser,
                currentUser.getId().equals(post.getUser().getId()),
                friendshipService.isFriends(currentUser, post.getUser()))) {
            throw new SecurityException("You don't have permission to view this post");
        }
    }

    // ------------------- Helper Methods -------------------

    private void validateUser(Users currentUser) {
        if (currentUser == null) throw new IllegalArgumentException("Authenticated user is required");
    }

    private Post findPostById(String postId) {
        return postRepository.findById(postId)
                .orElseThrow(() -> new EntityNotFoundException("Post not found with id: " + postId));
    }

    private void validateOwnership(Post post, Users currentUser) {
        if (!post.getUser().getId().equals(currentUser.getId())) {
            throw new SecurityException("You don't have permission to modify this post");
        }
    }

    private void uploadMediaFiles(Post post, MultipartFile image, MultipartFile video) {
        if (image != null && !image.isEmpty()) {
            log.info("Uploading image: {}", image.getOriginalFilename());
            post.setImageUrl(userService.uploadFile(image));
        }
        if (video != null && !video.isEmpty()) {
            log.info("Uploading video: {}", video.getOriginalFilename());
            post.setVideoUrl(userService.uploadFile(video));
        }
    }
}