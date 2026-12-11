package com.scim.controller;

import com.scim.exception.ForbiddenException;
import com.scim.exception.UnauthorizedException;
import com.scim.model.AppUser;
import com.scim.model.Role;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
public class Auth {
    public static final String SESSION_USER = "user";

    public AppUser current(HttpSession session) {
        return (AppUser) session.getAttribute(SESSION_USER);
    }

    public void signIn(HttpSession session, AppUser user) {
        session.setAttribute(SESSION_USER, user);
    }

    public AppUser require(HttpSession session, Role... roles) {
        AppUser user = current(session);
        if (user == null) {
            throw new UnauthorizedException("Please log in");
        }
        if (roles.length > 0 && !Arrays.asList(roles).contains(user.getRole())) {
            throw new ForbiddenException("Your role is not allowed to do this");
        }
        return user;
    }
}
