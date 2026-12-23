package com.scim.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** A login token that was ended by "log out": the server refuses it until it would have expired anyway. */
@Entity
@Table(name = "revoked_token")
@Getter
@Setter
@NoArgsConstructor
public class RevokedToken {
    /** The "jti" claim of the token. */
    @Id
    @Column(length = 36)
    private String jti;

    private LocalDateTime expiresAt;

    public RevokedToken(String jti, LocalDateTime expiresAt) {
        this.jti = jti;
        this.expiresAt = expiresAt;
    }
}
