package com._th.sem.Zingmate.post.repository;

import com._th.sem.Zingmate.post.entity.Post;
import com._th.sem.Zingmate.post.entity.TagApproval;
import com._th.sem.Zingmate.post.entity.TagApproval.TagStatus;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TagApprovalRepository extends JpaRepository<TagApproval, String> {

    @Query("SELECT ta FROM TagApproval ta WHERE ta.taggedUser = :user AND ta.status = :status")
    List<TagApproval> findByTaggedUserAndStatus(@Param("user") Users user, @Param("status") TagStatus status);

    @Query("SELECT ta FROM TagApproval ta WHERE ta.post = :post AND ta.taggedUser = :user")
    Optional<TagApproval> findByPostAndTaggedUser(@Param("post") Post post, @Param("user") Users user);

    @Query("SELECT ta FROM TagApproval ta WHERE ta.post = :post")
    List<TagApproval> findByPost(@Param("post") Post post);
}