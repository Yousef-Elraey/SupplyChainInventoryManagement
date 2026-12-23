package com.scim.repo;

import com.scim.model.RevokedToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface RevokedTokenRepository extends JpaRepository<RevokedToken, String> {
    /** Housekeeping: rows of tokens that have expired anyway are not needed any more. */
    void deleteByExpiresAtBefore(LocalDateTime time);
}
