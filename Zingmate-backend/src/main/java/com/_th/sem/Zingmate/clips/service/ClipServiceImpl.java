package com._th.sem.Zingmate.clips.service;

import com._th.sem.Zingmate.clips.dto.*;
import com._th.sem.Zingmate.clips.entity.Clip;
import com._th.sem.Zingmate.clips.entity.ClipComment;
import com._th.sem.Zingmate.clips.repository.ClipCommentRepository;
import com._th.sem.Zingmate.clips.repository.ClipRepository;
import com._th.sem.Zingmate.user.entity.Users;
import com._th.sem.Zingmate.user.role.Role;
import com._th.sem.Zingmate.user.service.UserService;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Full implementation of {@link ClipService}.
 *
 * ─── How media storage works ────────────────────────────────────────────────
 * Files are saved to the OS-specific directory configured in FileConfig
 * (e.g. /Users/chitra/galleryZ/ on Mac, D:/galleryZ/ on Windows).
 * The stored relative path is "/Uploads/<uuid>_<originalName>".
 * Clients resolve this to a full URL via the /media/** static mapping in
 * WebMvcConfig / WebSecurityConfig, or by prepending the backend base URL.
 * ────────────────────────────────────────────────────────────────────────────
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ClipServiceImpl implements ClipService {

    private final ClipRepository clipRepository;
    private final ClipCommentRepository commentRepository;
    private final UserService userService;

    // ─── Max page size guard ──────────────────────────────────────────────────
    private static final int MAX_PAGE_SIZE = 20;

    // ─────────────────────────────────────────────────────────────────────────
    // CLIP CRUD
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ClipResponseDto createClip(Users creator, ClipRequestDto dto,
                                      MultipartFile videoFile, MultipartFile thumbnailFile) {

        if (videoFile == null || videoFile.isEmpty()) {
            throw new IllegalArgumentException("Video file is required");
        }

        Clip clip = new Clip();
        clip.setUser(creator);
        clip.setCaption(dto.getCaption());
        clip.setCategory(dto.getCategory());

        if (dto.getHashtags() != null) {
            clip.setHashtags(dto.getHashtags());
        }

        // Persist video file via existing UserService helper
        String videoRelativePath = userService.uploadFile(videoFile);
        clip.setVideoUrl(videoRelativePath);
        log.info("Clip video stored at: {}", videoRelativePath);

        // Thumbnail is optional
        if (thumbnailFile != null && !thumbnailFile.isEmpty()) {
            String thumbRelativePath = userService.uploadFile(thumbnailFile);
            clip.setThumbnailUrl(thumbRelativePath);
            log.info("Clip thumbnail stored at: {}", thumbRelativePath);
        }

        Clip saved = clipRepository.save(clip);
        log.info("Created new clip [{}] by user [{}]", saved.getId(), creator.getUserHandle());
        return mapToResponse(saved, creator);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public ClipFeedResponseDto getFeed(String category, int page, int size, Users viewer) {
        int safeSize = Math.min(size, MAX_PAGE_SIZE);
        PageRequest pageRequest = PageRequest.of(page, safeSize);

        Page<Clip> clipsPage;
        if (category != null && !category.isBlank()) {
            clipsPage = clipRepository.findByCategoryIgnoreCaseOrderByCreatedDateDesc(category, pageRequest);
        } else {
            clipsPage = clipRepository.findAllByOrderByCreatedDateDesc(pageRequest);
        }

        List<ClipResponseDto> dtos = clipsPage.getContent().stream()
                .map(c -> mapToResponse(c, viewer))
                .collect(Collectors.toList());

        ClipFeedResponseDto feed = new ClipFeedResponseDto();
        feed.setClips(dtos);
        feed.setPage(clipsPage.getNumber());
        feed.setSize(clipsPage.getSize());
        feed.setTotalElements(clipsPage.getTotalElements());
        feed.setTotalPages(clipsPage.getTotalPages());
        feed.setLast(clipsPage.isLast());
        return feed;
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ClipResponseDto> getClipsByUser(String userId, Users viewer) {
        return clipRepository.findByUserIdOrderByCreatedDateDesc(userId).stream()
                .map(c -> mapToResponse(c, viewer))
                .collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ClipResponseDto getClipById(String clipId, Users viewer) {
        Clip clip = findClipOrThrow(clipId);
        clip.setViews(clip.getViews() + 1);
        clipRepository.save(clip);
        return mapToResponse(clip, viewer);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ClipResponseDto toggleLike(String clipId, Users viewer) {
        Clip clip = findClipOrThrow(clipId);

        boolean alreadyLiked = clip.getLikedBy().stream()
                .anyMatch(u -> u.getId().equals(viewer.getId()));

        if (alreadyLiked) {
            clip.getLikedBy().removeIf(u -> u.getId().equals(viewer.getId()));
            log.debug("User [{}] unliked clip [{}]", viewer.getUserHandle(), clipId);
        } else {
            clip.getLikedBy().add(viewer);
            log.debug("User [{}] liked clip [{}]", viewer.getUserHandle(), clipId);
        }

        Clip saved = clipRepository.save(clip);
        return mapToResponse(saved, viewer);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ClipResponseDto toggleSave(String clipId, Users viewer) {
        Clip clip = findClipOrThrow(clipId);

        boolean alreadySaved = clip.getSavedBy().stream()
                .anyMatch(u -> u.getId().equals(viewer.getId()));

        if (alreadySaved) {
            clip.getSavedBy().removeIf(u -> u.getId().equals(viewer.getId()));
            log.debug("User [{}] un-saved clip [{}]", viewer.getUserHandle(), clipId);
        } else {
            clip.getSavedBy().add(viewer);
            log.debug("User [{}] saved clip [{}]", viewer.getUserHandle(), clipId);
        }

        Clip saved = clipRepository.save(clip);
        return mapToResponse(saved, viewer);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void deleteClip(String clipId, Users requester) {
        Clip clip = findClipOrThrow(clipId);

        boolean isOwner = clip.getUser().getId().equals(requester.getId());
        boolean isAdmin = requester.getRole() == Role.ROLE_ADMIN;

        if (!isOwner && !isAdmin) {
            throw new SecurityException("You are not allowed to delete this clip");
        }

        clipRepository.delete(clip);
        log.info("Clip [{}] deleted by [{}]", clipId, requester.getUserHandle());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // COMMENTS
    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public ClipCommentResponseDto addComment(String clipId, ClipCommentRequestDto dto, Users author) {
        Clip clip = findClipOrThrow(clipId);

        ClipComment comment = new ClipComment();
        comment.setClip(clip);
        comment.setUser(author);
        comment.setText(dto.getText());

        if (dto.getParentCommentId() != null && !dto.getParentCommentId().isBlank()) {
            ClipComment parent = commentRepository.findById(dto.getParentCommentId())
                    .orElseThrow(() -> new EntityNotFoundException("Parent comment not found"));
            comment.setParentComment(parent);
        }

        ClipComment saved = commentRepository.save(comment);
        log.info("Comment [{}] added by [{}] on clip [{}]", saved.getId(), author.getUserHandle(), clipId);
        return mapCommentToResponse(saved);
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ClipCommentResponseDto> getComments(String clipId) {
        // Verify the clip exists
        findClipOrThrow(clipId);

        List<ClipComment> topLevel =
                commentRepository.findByClipIdAndParentCommentIsNullOrderByCreatedDateAsc(clipId);

        return topLevel.stream()
                .map(comment -> {
                    ClipCommentResponseDto dto = mapCommentToResponse(comment);
                    // Attach replies
                    List<ClipComment> replies =
                            commentRepository.findByParentCommentIdOrderByCreatedDateAsc(comment.getId());
                    dto.setReplies(replies.stream()
                            .map(this::mapCommentToResponse)
                            .collect(Collectors.toList()));
                    return dto;
                })
                .collect(Collectors.toList());
    }

    // ─────────────────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public void deleteComment(String commentId, Users requester) {
        ClipComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new EntityNotFoundException("Comment not found: " + commentId));

        boolean isAuthor = comment.getUser().getId().equals(requester.getId());
        boolean isAdmin = requester.getRole() == Role.ROLE_ADMIN;

        if (!isAuthor && !isAdmin) {
            throw new SecurityException("You are not allowed to delete this comment");
        }

        commentRepository.delete(comment);
        log.info("Comment [{}] deleted by [{}]", commentId, requester.getUserHandle());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MAPPING HELPERS
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Convert a Clip entity + viewing user into the full ClipResponseDto.
     * The viewer parameter is used to compute isLiked and isSaved flags.
     */
    private ClipResponseDto mapToResponse(Clip clip, Users viewer) {
        ClipResponseDto dto = new ClipResponseDto();
        dto.setId(clip.getId());

        Users creator = clip.getUser();
        dto.setCreatorId(creator.getId());
        dto.setCreatorHandle(creator.getUserHandle());
        dto.setCreatorDisplayName(creator.getFirstName() + " " + creator.getLastName());
        dto.setCreatorProfilePicture(resolveUrl(creator.getProfilePicture()));

        dto.setVideoUrl(resolveUrl(clip.getVideoUrl()));
        dto.setThumbnailUrl(resolveUrl(clip.getThumbnailUrl()));
        dto.setCaption(clip.getCaption());
        dto.setCategory(clip.getCategory());
        dto.setHashtags(clip.getHashtags());

        dto.setLikes(clip.getLikedBy().size());
        dto.setSaves(clip.getSavedBy().size());
        dto.setViews(clip.getViews());
        dto.setCommentCount(commentRepository.countByClipId(clip.getId()));

        if (viewer != null) {
            dto.setLiked(clip.getLikedBy().stream().anyMatch(u -> u.getId().equals(viewer.getId())));
            dto.setSaved(clip.getSavedBy().stream().anyMatch(u -> u.getId().equals(viewer.getId())));
        }

        dto.setCreatedDate(clip.getCreatedDate());
        dto.setAgo(timeAgo(clip.getCreatedDate()));
        return dto;
    }

    private ClipCommentResponseDto mapCommentToResponse(ClipComment comment) {
        ClipCommentResponseDto dto = new ClipCommentResponseDto();
        dto.setId(comment.getId());

        Users author = comment.getUser();
        dto.setAuthorId(author.getId());
        dto.setAuthorHandle(author.getUserHandle());
        dto.setAuthorDisplayName(author.getFirstName() + " " + author.getLastName());
        dto.setAuthorProfilePicture(resolveUrl(author.getProfilePicture()));

        dto.setText(comment.getText());
        dto.setParentCommentId(
                comment.getParentComment() != null ? comment.getParentComment().getId() : null);
        dto.setReplies(new ArrayList<>());  // populated separately in getComments()

        dto.setCreatedDate(comment.getCreatedDate());
        dto.setAgo(timeAgo(comment.getCreatedDate()));
        return dto;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // UTILITIES
    // ─────────────────────────────────────────────────────────────────────────

    private Clip findClipOrThrow(String clipId) {
        return clipRepository.findById(clipId)
                .orElseThrow(() -> new EntityNotFoundException("Clip not found: " + clipId));
    }

    /**
     * Convert a stored relative path like "/Uploads/xxx.mp4"
     * into a media-serving path that matches the existing frontend pattern:
     * the frontend prepends environment.baseUrl so this returns "/media/xxx.mp4".
     *
     * Matches the same transform in UserService.getImageUrl() used by user.service.ts.
     */
    private String resolveUrl(String storedPath) {
        if (storedPath == null) return null;
        return storedPath.replaceFirst("(?i)^/[Uu]ploads/", "/media/");
    }

    /**
     * Produces a human-readable relative time string (e.g. "3 hours ago").
     */
    private String timeAgo(LocalDateTime dateTime) {
        if (dateTime == null) return "";
        Duration d = Duration.between(dateTime, LocalDateTime.now());
        if (d.toMinutes() < 1) return "Just now";
        if (d.toMinutes() < 60) return d.toMinutes() + " min ago";
        if (d.toHours() < 24) return d.toHours() + " hours ago";
        if (d.toDays() < 7) return d.toDays() + " days ago";
        return dateTime.toLocalDate().toString();
    }
}
