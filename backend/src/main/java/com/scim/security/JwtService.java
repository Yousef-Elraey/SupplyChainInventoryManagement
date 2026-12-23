package com.scim.security;

import com.scim.model.AppUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Date;
import java.util.UUID;

/** Creates and checks the JWT access tokens. A token carries the username and the role of the user. */
@Slf4j
@Service
public class JwtService {
    public static final String ROLE_CLAIM = "role";
    private static final int MIN_SECRET_BYTES = 32;

    private final SecretKey key;
    private final Duration lifetime;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expiration-minutes:60}") long expirationMinutes) {
        if (expirationMinutes <= 0) {
            throw new IllegalStateException("app.jwt.expiration-minutes must be greater than 0");
        }
        this.lifetime = Duration.ofMinutes(expirationMinutes);

        byte[] secretBytes;
        if (secret == null || secret.isBlank()) {
            // Safe default: nobody can forge tokens with a secret that is not written anywhere.
            secretBytes = new byte[64];
            new SecureRandom().nextBytes(secretBytes);
            log.warn("app.jwt.secret is not set: using a random secret. Login tokens will stop working "
                    + "when the application restarts. Set the JWT_SECRET environment variable to keep them valid.");
        } else {
            secretBytes = secret.getBytes(StandardCharsets.UTF_8);
            if (secretBytes.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException("app.jwt.secret must be at least " + MIN_SECRET_BYTES + " characters long");
            }
        }
        this.key = Keys.hmacShaKeyFor(secretBytes);
    }

    public String generateToken(AppUser user) {
        Date now = new Date();
        var builder = Jwts.builder()
                .id(UUID.randomUUID().toString()) // unique token id: this is what "log out" revokes
                .subject(user.getUsername())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + lifetime.toMillis()));
        if (user.getRole() != null) {
            builder.claim(ROLE_CLAIM, user.getRole().name());
        }
        return builder.signWith(key).compact();
    }

    /**
     * Checks the signature and the expiry date and returns the claims.
     *
     * @throws JwtException             if the token is invalid or expired
     * @throws IllegalArgumentException if the token is empty
     */
    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public long expiresInSeconds() {
        return lifetime.toSeconds();
    }
}
