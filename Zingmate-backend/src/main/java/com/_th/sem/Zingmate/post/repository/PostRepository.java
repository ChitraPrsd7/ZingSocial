package com._th.sem.Zingmate.post.repository;

import com._th.sem.Zingmate.post.entity.Post;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostRepository extends JpaRepository<Post, String> {

    List<Post> findByUserOrderByCreatedDateDesc(Users user);

    @EntityGraph(attributePaths = {"user", "taggedUsers", "reactions"})
    @Query("SELECT DISTINCT p FROM Post p WHERE p.visibility = 'PUBLIC' " +
            "OR (p.visibility = 'FRIENDS' AND (p.user IN :friends OR p.user = :user)) " +
            "OR (p.visibility = 'PRIVATE' AND p.user = :user) " +
            "ORDER BY p.createdDate DESC")
    List<Post> findFeedPosts(@Param("user") Users user, @Param("friends") List<Users> friends);

    long countByOriginalPost(Post originalPost);

    @Query("SELECT DISTINCT p FROM Post p JOIN p.hashtags h WHERE h = :hashtag ORDER BY p.createdDate DESC")
    List<Post> findByHashtag(@Param("hashtag") String hashtag);

    @Query("SELECT DISTINCT p FROM Post p JOIN p.taggedUsers t WHERE t = :user ORDER BY p.createdDate DESC")
    List<Post> findByTaggedUser(@Param("user") Users user);

    @Query("SELECT DISTINCT p FROM Post p LEFT JOIN FETCH p.user LEFT JOIN FETCH p.taggedUsers LEFT JOIN FETCH p.reactions " +
            "WHERE p.user = :user OR EXISTS (SELECT 1 FROM TagApproval ta WHERE ta.post = p AND ta.taggedUser = :user AND ta.status = 'APPROVED') " +
            "ORDER BY p.createdDate DESC")
    List<Post> findByUserOrApprovedTaggedOrderByCreatedDateDesc(@Param("user") Users user);
}