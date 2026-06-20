package com._th.sem.Zingmate.auth.repository;


import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminRepository extends JpaRepository<Users, Long> {
  Optional<Users> findByEmail(String email);
}
