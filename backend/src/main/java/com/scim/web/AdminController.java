package com.scim.web;

import com.scim.dto.UserRequest;
import com.scim.model.AppUser;
import com.scim.model.AuditLog;
import com.scim.model.Role;
import com.scim.service.AuditService;
import com.scim.service.UserService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** User accounts, roles and the audit log. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AdminController {
    private final UserService userService;
    private final AuditService auditService;
    private final Auth auth;

    @GetMapping("/roles")
    public Map<String, String> roles(HttpSession session) {
        auth.require(session);
        return userService.roles();
    }

    @GetMapping("/users")
    public List<AppUser> listUsers(HttpSession session) {
        auth.require(session, Role.ADMIN);
        return userService.list();
    }

    @PostMapping("/users")
    public AppUser addUser(@RequestBody UserRequest request, HttpSession session) {
        AppUser admin = auth.require(session, Role.ADMIN);
        return userService.create(request, admin.getUsername());
    }

    @GetMapping("/audit")
    public List<AuditLog> auditLog(HttpSession session) {
        auth.require(session, Role.OWNER, Role.ADMIN, Role.WAREHOUSE_MANAGER);
        return auditService.recent();
    }
}
