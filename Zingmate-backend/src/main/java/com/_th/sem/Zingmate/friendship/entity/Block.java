package com._th.sem.Zingmate.friendship.entity;

import com._th.sem.Zingmate.common.Auditable;
import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "blocks", uniqueConstraints = @UniqueConstraint(columnNames = {"blocker_id", "blocked_id"}))
public class Block extends Auditable {

    @Id
    private String id = UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blocker_id", nullable = false)
    private Users blocker;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blocked_id", nullable = false)
    private Users blocked;

    public String getId() { return id; }
    public Users getBlocker() { return blocker; }
    public void setBlocker(Users blocker) { this.blocker = blocker; }
    public Users getBlocked() { return blocked; }
    public void setBlocked(Users blocked) { this.blocked = blocked; }
}