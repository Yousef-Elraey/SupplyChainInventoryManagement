package com.scim.service;

import com.scim.dto.LoginRequest;
import com.scim.dto.LoginResponse;
import com.scim.exception.UnauthorizedException;
import com.scim.model.AppUser;
import com.scim.repo.AppUserRepository;
import com.scim.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final String WRONG_LOGIN = "Wrong username or password";

    private final AppUserRepository users;
    private final AuditService audit;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    /** Checks the username and password and returns a JWT with the user, or throws an error. */
    public LoginResponse login(LoginRequest request) {
        if (request == null || request.getUsername() == null || request.getPassword() == null) {
            throw new UnauthorizedException(WRONG_LOGIN);
        }
        AppUser user = users.findByUsername(request.getUsername())
                .orElseThrow(() -> new UnauthorizedException(WRONG_LOGIN));
        if (!passwordMatches(user, request.getPassword())) {
            throw new UnauthorizedException(WRONG_LOGIN);
        }
        audit.log(user.getUsername(), "LOGIN", "");
        return new LoginResponse(jwtService.generateToken(user), "Bearer", jwtService.expiresInSeconds(), user);
    }

    /** Tokens are stateless, so the client simply throws its token away. This only writes the audit log entry. */
    public void logout(String username) {
        audit.log(username, "LOGOUT", "");
    }

    /** The account behind the token. Fails if the account no longer exists. */
    public AppUser currentUser(String username) {
        return users.findByUsername(username)
                .orElseThrow(() -> new UnauthorizedException("Please log in"));
    }

    /** Accepts BCrypt hashes and the old SHA-256 hashes. An old hash is replaced by a BCrypt hash after a correct login. */
    private boolean passwordMatches(AppUser user, String rawPassword) {
        String stored = user.getPasswordHash();
        if (stored == null) {
            return false;
        }
        if (Passwords.isLegacyHash(stored)) {
            if (!Passwords.matchesLegacy(rawPassword, stored)) {
                return false;
            }
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            users.save(user);
            return true;
        }
        return passwordEncoder.matches(rawPassword, stored);
    }
}
