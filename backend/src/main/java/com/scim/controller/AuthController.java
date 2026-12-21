package com.scim.controller;

import com.scim.dto.LoginRequest;
import com.scim.dto.LoginResponse;
import com.scim.model.AppUser;
import com.scim.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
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
            description = "Tokens are stateless: the client logs out by discarding its token. "
                    + "This call only records the logout in the audit log. Status 200.")
    public ResponseEntity<Map<String, String>> logout(Authentication authentication) {
        authService.logout(authentication.getName());
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    @GetMapping("/me")
    @Operation(summary = "Current user", description = "The account that the token belongs to. Status 200.")
    public ResponseEntity<AppUser> me(Authentication authentication) {
        return ResponseEntity.ok(authService.currentUser(authentication.getName()));
    }
}
