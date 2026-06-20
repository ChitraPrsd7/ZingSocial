package com._th.sem.Zingmate.chat.repository;

import com._th.sem.Zingmate.chat.entity.Conversation;
import com._th.sem.Zingmate.chat.entity.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface MessageRepository extends JpaRepository<Message, String> {

    @Query("SELECT m FROM Message m WHERE m.conversation = :conv " +
            "AND m.isDeleted = false AND m.isUnsent = false " +
            "ORDER BY m.sentAt DESC")
    Page<Message> findActiveByConversation(@Param("conv") Conversation conv, Pageable pageable);
}