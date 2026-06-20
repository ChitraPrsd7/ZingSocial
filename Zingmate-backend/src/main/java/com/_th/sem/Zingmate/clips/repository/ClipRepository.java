package com._th.sem.Zingmate.clips.repository;

import com._th.sem.Zingmate.clips.entity.Clip;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClipRepository extends JpaRepository<Clip, String> {

    /**
     * Paginated global feed ordered by newest first.
     * Called by the infinite-scroll feed endpoint.
     */
    Page<Clip> findAllByOrderByCreatedDateDesc(Pageable pageable);

    /**
     * Category-filtered paginated feed.
     * Case-insensitive match so "Food" == "food".
     */
    Page<Clip> findByCategoryIgnoreCaseOrderByCreatedDateDesc(String category, Pageable pageable);

    /**
     * All clips created by a specific user, newest first.
     */
    List<Clip> findByUserIdOrderByCreatedDateDesc(String userId);

    /**
     * Hashtag search — returns clips that contain the given hashtag string.
     * Clips can have multiple hashtags via the clip_hashtags element collection.
     */
    @Query("SELECT c FROM Clip c JOIN c.hashtags h WHERE LOWER(h) = LOWER(:tag) ORDER BY c.createdDate DESC")
    List<Clip> findByHashtag(@Param("tag") String tag);
}
