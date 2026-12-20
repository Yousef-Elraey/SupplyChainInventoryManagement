package com.scim.service;

import com.scim.dto.LoginRequest;
import com.scim.exception.UnauthorizedException;
import com.scim.model.AppUser;
import com.scim.repo.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final String WRONG_LOGIN = "Wrong username or password";

    private final AppUserRepository users;
    private final AuditService audit;

    /** Checks the username and password and returns the user, or throws an error. */
    public AppUser login(LoginRequest request) {
        if (request == null || request.getUsername() == null || request.getPassword() == null) {
            throw new UnauthorizedException(WRONG_LOGIN);
        }
        AppUser user = users.findByUsername(request.getUsername())
                .orElseThrow(() -> new UnauthorizedException(WRONG_LOGIN));
        if (!user.getPasswordHash().equals(Passwords.hash(request.getPassword()))) {
            throw new UnauthorizedException(WRONG_LOGIN);
        }
        audit.log(user.getUsername(), "LOGIN", "");
        return user;
    }

    public void logout(AppUser user) {
        if (user != null) {
            audit.log(user.getUsername(), "LOGOUT", "");
        }
    }
}
