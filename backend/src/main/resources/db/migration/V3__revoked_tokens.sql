-- Tokens that were ended by "log out" before they expired. A JWT cannot be taken back by itself, so the server remembers
-- its id (the "jti" claim) and refuses it. A row is only needed until the token would have expired anyway.
CREATE TABLE revoked_token (
    jti        VARCHAR(36) NOT NULL PRIMARY KEY,
    expires_at DATETIME    NOT NULL,
    INDEX idx_revoked_token_expires_at (expires_at)
);
