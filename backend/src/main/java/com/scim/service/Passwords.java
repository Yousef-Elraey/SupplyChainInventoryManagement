package com.scim.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * The OLD password format: a plain SHA-256 hash (64 hex characters). It is only kept so that accounts created before
 * the move to BCrypt can still log in. AuthService re-saves such a password as BCrypt right after a successful login,
 * and every new password is hashed with BCrypt (the PasswordEncoder bean), never with this class.
 */
public final class Passwords {
    private Passwords() {
    }

    /** True if the stored hash is in the old SHA-256 format (BCrypt hashes start with "$2"). */
    public static boolean isLegacyHash(String stored) {
        return stored != null && stored.matches("[0-9a-fA-F]{64}");
    }

    public static boolean matchesLegacy(String rawPassword, String stored) {
        byte[] expected = sha256(rawPassword).getBytes(StandardCharsets.UTF_8);
        byte[] actual = stored.toLowerCase().getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, actual); // constant-time comparison
    }

    private static String sha256(String password) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(password.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
