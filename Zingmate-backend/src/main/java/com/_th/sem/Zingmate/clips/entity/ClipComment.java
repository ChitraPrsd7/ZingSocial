package com._th.sem.Zingmate.clips.entity;

import com._th.sem.Zingmate.common.Auditable;
import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.UUID;

/**
 * A comment posted on a Zing Clip.
 *
 * Supports one level of replies via parentComment self-join.
 */
@Data
@EqualsAndHashCode(callSuper = true)
@Entity
@Table(name = "clip_comments")
public class ClipComment extends Auditable {

    @Id
    @Column(nullable = false, updatable = false)
    private String id = UUID.randomUUID().toString();

    /** The clip this comment belongs to */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clip_id", nullable = false)
    private Clip clip;

    /** Author of the comment */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private Users user;

    @Column(length = 1000, nullable = false)
    private String text;

    /**
     * Non-null when this is a reply to another comment.
     * Depth is intentionally limited to 1 (replies-to-replies are not persisted).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_comment_id")
    private ClipComment parentComment;
}
