package com._th.sem.Zingmate.post.repository;

import com._th.sem.Zingmate.post.entity.Comment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
@Repository
public interface CommentRepository extends JpaRepository<Comment, String> {

    @EntityGraph(attributePaths = {"user", "replies.user", "replies.replies.user", "replies.replies.replies.user"})
    @Query("SELECT c FROM Comment c LEFT JOIN FETCH c.user WHERE c.post.id = :postId AND c.parentComment IS NULL")
    List<Comment> findByPostIdAndParentCommentIsNull(@Param("postId") String postId);

    @EntityGraph(attributePaths = {"user", "replies.user", "replies.replies.user", "replies.replies.replies.user"})
    @Query("SELECT c FROM Comment c LEFT JOIN FETCH c.user WHERE c.parentComment.id = :parentCommentId")
    List<Comment> findByParentCommentId(@Param("parentCommentId") String parentCommentId);
}