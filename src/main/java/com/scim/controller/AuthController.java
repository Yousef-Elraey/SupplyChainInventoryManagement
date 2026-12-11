package com.scim.controller;

import com.scim.dto.LoginRequest;
import com.scim.model.AppUser;
import com.scim.service.AuthService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final Auth auth;

    @PostMapping("/login")
    public AppUser login(@RequestBody LoginRequest request, HttpSession session) {
        AppUser user = authService.login(request);
        auth.signIn(session, user);
        return user;
    }

    @PostMapping("/logout")
    public Map<String, String> logout(HttpSession session) {
        authService.logout(auth.current(session));
        session.invalidate();
        return Map.of("status", "ok");
    }

    @GetMapping("/me")
    public AppUser me(HttpSession session) {
        return auth.require(session);
    }
}
