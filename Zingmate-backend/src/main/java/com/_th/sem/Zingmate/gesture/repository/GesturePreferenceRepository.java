package com._th.sem.Zingmate.gesture.repository;

import com._th.sem.Zingmate.gesture.entity.GesturePreference;
import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GesturePreferenceRepository extends JpaRepository<GesturePreference, Long> {
    Optional<GesturePreference> findByUser(Users user);
    Optional<GesturePreference> findByUserId(String userId);
    boolean existsByUser(Users user);
}
