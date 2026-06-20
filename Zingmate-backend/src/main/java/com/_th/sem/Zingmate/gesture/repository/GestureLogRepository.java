package com._th.sem.Zingmate.gesture.repository;

import com._th.sem.Zingmate.gesture.entity.GestureLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface GestureLogRepository extends JpaRepository<GestureLog, Long> {

    List<GestureLog> findByUserIdOrderByTimestampDesc(String userId);

    List<GestureLog> findByUserIdAndTimestampAfterOrderByTimestampDesc(
            String userId, LocalDateTime after);

    @Query("SELECT g.gestureType, COUNT(g) FROM GestureLog g " +
           "WHERE g.user.id = :userId AND g.timestamp >= :since " +
           "GROUP BY g.gestureType ORDER BY COUNT(g) DESC")
    List<Object[]> countByGestureTypeSince(
            @Param("userId") String userId,
            @Param("since") LocalDateTime since);

    @Query("SELECT COUNT(g) FROM GestureLog g " +
           "WHERE g.user.id = :userId AND g.timestamp >= :since")
    Long countTotalGesturesSince(
            @Param("userId") String userId,
            @Param("since") LocalDateTime since);

    @Query("SELECT CAST(g.timestamp AS date), COUNT(g) FROM GestureLog g " +
           "WHERE g.user.id = :userId AND g.timestamp >= :since " +
           "GROUP BY CAST(g.timestamp AS date) ORDER BY CAST(g.timestamp AS date)")
    List<Object[]> countDailyGesturesSince(
            @Param("userId") String userId,
            @Param("since") LocalDateTime since);
}
