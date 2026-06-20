package com._th.sem.Zingmate.clips.repository;

import com._th.sem.Zingmate.clips.entity.ClipComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClipCommentRepository extends JpaRepository<ClipComment, String> {

    /**
     * All top-level comments (no parent) for a given clip, oldest first.
     * Replies are fetched separately to keep payloads small.
     */
    List<ClipComment> findByClipIdAndParentCommentIsNullOrderByCreatedDateAsc(String clipId);

    /**
     * Direct replies to a specific parent comment.
     */
    List<ClipComment> findByParentCommentIdOrderByCreatedDateAsc(String parentCommentId);

    /** Total comment count for a clip (top-level + replies). */
    long countByClipId(String clipId);
}
