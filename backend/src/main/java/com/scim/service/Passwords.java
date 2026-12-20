package com.scim.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Passwords are never stored as plain text: only their SHA-256 hash is saved. */
public final class Passwords {
    private Passwords() {
    }

    public static String hash(String password) {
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
