package com.scim.controller;

import com.scim.dto.LoginRequest;
import com.scim.dto.LoginResponse;
import com.scim.model.AppUser;
import com.scim.security.JwtAuthenticationFilter;
import com.scim.service.AuthService;
import io.jsonwebtoken.Claims;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Log in to get a JWT, then send it as 'Authorization: Bearer <token>'")
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    @SecurityRequirements // no token needed for this one call
    @Operation(summary = "Log in",
            description = "Checks the username and password and returns a JWT access token together with the user. Status 200.")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    @Operation(summary = "Log out",
            description = "Revokes the token that was used for this call: the server refuses it from now on, even if it was "
                    + "copied (its id is kept in the revoked_token table until it would have expired anyway). The client must "
                    + "also discard its copy. The logout is written to the audit log. Status 200.")
    public ResponseEntity<Map<String, String>> logout(Authentication authentication,
                                                      @RequestAttribute(JwtAuthenticationFilter.CLAIMS_ATTRIBUTE) Claims claims) {
        authService.logout(authentication.getName(), claims.getId(), claims.getExpiration());
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    @GetMapping("/me")
    @Operation(summary = "Current user", description = "The account that the token belongs to. Status 200.")
    public ResponseEntity<AppUser> me(Authentication authentication) {
        return ResponseEntity.ok(authService.currentUser(authentication.getName()));
    }
}
