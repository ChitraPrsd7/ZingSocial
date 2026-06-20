package com._th.sem.Zingmate.friendship.entity;

import com._th.sem.Zingmate.common.Auditable;
import com._th.sem.Zingmate.user.entity.Users;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "friendships", uniqueConstraints = @UniqueConstraint(columnNames = {"sender_id", "receiver_id"}))
public class Friendship extends Auditable {

    @Id
    private String id = UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private Users sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receiver_id", nullable = false)
    private Users receiver;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FriendshipStatus status = FriendshipStatus.PENDING;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Users getSender() { return sender; }
    public void setSender(Users sender) { this.sender = sender; }
    public Users getReceiver() { return receiver; }
    public void setReceiver(Users receiver) { this.receiver = receiver; }
    public FriendshipStatus getStatus() { return status; }
    public void setStatus(FriendshipStatus status) { this.status = status; }
}