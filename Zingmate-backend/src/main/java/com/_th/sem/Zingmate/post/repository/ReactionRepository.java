package com._th.sem.Zingmate.post.repository;

import com._th.sem.Zingmate.post.entity.Post;
import com._th.sem.Zingmate.post.entity.Reaction;
import com._th.sem.Zingmate.post.entity.ReactionType;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReactionRepository extends JpaRepository<Reaction, String> {

    Optional<Reaction> findByPostAndUser(Post post, Users user);

    void deleteByPostAndUser(Post post, Users user);

    @Query("SELECT r.user FROM Reaction r WHERE r.post = :post AND r.type = :type")
    List<Users> findUsersByPostAndType(@Param("post") Post post, @Param("type") ReactionType type);
}
