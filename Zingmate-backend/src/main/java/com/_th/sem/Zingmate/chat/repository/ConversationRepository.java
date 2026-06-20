package com._th.sem.Zingmate.chat.repository;

import com._th.sem.Zingmate.chat.entity.Conversation;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, String> {

    /**
     * Find conversation between two users — in either direction.
     * Uses consistent ordering (user1.id < user2.id) so this works perfectly.
     */
    @Query("""
        SELECT c FROM Conversation c 
        WHERE (c.user1 = :u1 AND c.user2 = :u2) 
           OR (c.user1 = :u2 AND c.user2 = :u1)
        """)
    Optional<Conversation> findBetween(@Param("u1") Users u1, @Param("u2") Users u2);

    /**
     * Find all conversations for a user, ordered by most recent message
     * + FETCH both users eagerly → prevents LazyInitializationException when building DTOs
     */
    @EntityGraph(attributePaths = {"user1", "user2"})
    @Query("""
        SELECT c FROM Conversation c 
        WHERE c.user1 = :user OR c.user2 = :user 
        ORDER BY c.lastMessageAt DESC
        """)
    List<Conversation> findAllByUserOrderByLastMessageAtDesc(@Param("user") Users user);

    /**
     * Alternative: Even cleaner method name (you can use either)
     */
    default List<Conversation> findConversationsForUser(Users user) {
        return findAllByUserOrderByLastMessageAtDesc(user);
    }

    /**
     * Optional: Find by exact user1/user2 (rarely needed if you always order by ID)
     * Keep only if used elsewhere
     */
    Optional<Conversation> findByUser1AndUser2(Users user1, Users user2);
}