package com.scim.dto;

import com.scim.model.AppUser;
import io.swagger.v3.oas.annotations.media.Schema;

/** What POST /api/login returns: the token to send with every later request, and the logged-in user. */
public record LoginResponse(
        @Schema(description = "JWT access token") String token,
        @Schema(description = "Always Bearer: send the header 'Authorization: Bearer <token>'", example = "Bearer") String tokenType,
        @Schema(description = "Seconds until the token expires", example = "3600") long expiresInSeconds,
        @Schema(description = "The logged-in user") AppUser user) {
}
