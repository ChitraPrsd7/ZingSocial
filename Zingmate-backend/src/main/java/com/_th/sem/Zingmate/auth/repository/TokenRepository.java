package com._th.sem.Zingmate.auth.repository;

import com._th.sem.Zingmate.auth.entity.Token;

import com._th.sem.Zingmate.user.entity.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TokenRepository extends JpaRepository<Token, Long> {
    Optional<Token> findByUser(Users user);
    Optional<Token> findByRefreshToken(String refreshToken);
}
