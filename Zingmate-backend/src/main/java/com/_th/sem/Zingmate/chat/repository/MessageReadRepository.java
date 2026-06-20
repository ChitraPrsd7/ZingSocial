package com._th.sem.Zingmate.chat.repository;

import com._th.sem.Zingmate.chat.entity.MessageRead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MessageReadRepository extends JpaRepository<MessageRead, String> {}