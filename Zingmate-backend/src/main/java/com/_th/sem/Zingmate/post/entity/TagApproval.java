package com._th.sem.Zingmate.post.entity;

import com._th.sem.Zingmate.common.Auditable;
import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.UUID;

@Data
@EqualsAndHashCode(callSuper = true)
@Entity
@Table(name = "tag_approvals")
public class TagApproval extends Auditable {

    @Id
    private String id = UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tagged_user_id", nullable = false)
    private Users taggedUser;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TagStatus status = TagStatus.PENDING;

    public enum TagStatus {
        PENDING, APPROVED, REJECTED
    }
}