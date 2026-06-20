package com._th.sem.Zingmate.friendship.repository;

import com._th.sem.Zingmate.friendship.entity.Block;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BlockRepository extends JpaRepository<Block, String> {
    Optional<Block> findByBlockerAndBlocked(Users blocker, Users blocked);

    @Query("SELECT b FROM Block b WHERE b.blocker = :blocker")
    List<Block> findByBlocker(@Param("blocker") Users blocker);
}