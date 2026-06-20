package com._th.sem.Zingmate.friendship.repository;

import com._th.sem.Zingmate.friendship.entity.Friendship;
import com._th.sem.Zingmate.friendship.entity.FriendshipStatus;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendshipRepository extends JpaRepository<Friendship, String> {

    // FIXED: Fetch sender & receiver to avoid lazy loading error
    @Query("""
        SELECT f FROM Friendship f 
        JOIN FETCH f.sender 
        JOIN FETCH f.receiver 
        WHERE (f.sender = :u1 AND f.receiver = :u2) 
           OR (f.sender = :u2 AND f.receiver = :u1)
        """)
    Optional<Friendship> findFriendshipBetween(@Param("u1") Users u1, @Param("u2") Users u2);

    // FINAL: This one fixes your 500 error
    @Query("""
        SELECT f FROM Friendship f 
        JOIN FETCH f.sender 
        JOIN FETCH f.receiver 
        WHERE (f.sender = :user OR f.receiver = :user) 
          AND f.status = 'ACCEPTED'
        """)
    List<Friendship> findFriendsByUser(@Param("user") Users user);

    @Query("SELECT f FROM Friendship f WHERE f.receiver = :receiver AND f.status = :status")
    List<Friendship> findByReceiverAndStatus(@Param("receiver") Users receiver, @Param("status") FriendshipStatus status);

    @Query("SELECT f FROM Friendship f WHERE f.sender = :sender AND f.status = :status")
    List<Friendship> findBySenderAndStatus(@Param("sender") Users sender, @Param("status") FriendshipStatus status);

    @Override
    @Query("SELECT f FROM Friendship f LEFT JOIN FETCH f.sender LEFT JOIN FETCH f.receiver WHERE f.id = :id")
    Optional<Friendship> findById(@Param("id") String id);
}