package com.scim.security;

import com.scim.model.RevokedToken;
import com.scim.repo.RevokedTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;

/**
 * "Log out" for stateless tokens. A JWT cannot be taken back, so its id is written to the revoked_token table and
 * JwtAuthenticationFilter refuses any token that is listed there. A row is removed once the token would have expired
 * anyway, so the table stays small.
 *
 * Tokens issued before this feature have no id (jti): they cannot be revoked and simply expire.
 */
@Service
@RequiredArgsConstructor
public class TokenRevocationService {
    private final RevokedTokenRepository repo;

    @Transactional
    public void revoke(String tokenId, Date expiration) {
        if (tokenId == null) {
            return;
        }
        repo.deleteByExpiresAtBefore(LocalDateTime.now()); // forget tokens that expired anyway
        if (!repo.existsById(tokenId)) {
            repo.save(new RevokedToken(tokenId, LocalDateTime.ofInstant(expiration.toInstant(), ZoneId.systemDefault())));
        }
    }

    /** Called on every request with a token: one lookup by primary key. */
    @Transactional(readOnly = true)
    public boolean isRevoked(String tokenId) {
        return tokenId != null && repo.existsById(tokenId);
    }
}
