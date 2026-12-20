package com.scim.service;

import com.scim.dto.UserRequest;
import com.scim.exception.BadRequestException;
import com.scim.exception.ConflictException;
import com.scim.model.AppUser;
import com.scim.model.Role;
import com.scim.repo.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {
    private final AppUserRepository users;
    private final AuditService audit;

    public List<AppUser> list() {
        return users.findAll();
    }

    /** All roles as {name: label}, so the UI does not need its own copy of the list. */
    public Map<String, String> roles() {
        Map<String, String> result = new LinkedHashMap<>();
        for (Role role : Role.values()) {
            result.put(role.name(), role.getLabel());
        }
        return result;
    }

    @Transactional
    public AppUser create(UserRequest r, String adminName) {
        if (r.getUsername() == null || r.getUsername().isBlank()
                || r.getPassword() == null || r.getPassword().length() < 4) {
            throw new BadRequestException("Enter a username and a password of at least 4 characters");
        }
        if (r.getRole() == null) {
            throw new BadRequestException("Choose a valid role");
        }
        String username = r.getUsername().trim();
        if (users.findByUsername(username).isPresent()) {
            throw new ConflictException("This username is already taken");
        }
        AppUser u = new AppUser();
        u.setUsername(username);
        u.setPasswordHash(Passwords.hash(r.getPassword()));
        u.setFullName(r.getFullName() == null || r.getFullName().isBlank() ? username : r.getFullName().trim());
        u.setRole(r.getRole());
        AppUser saved = users.save(u);
        audit.log(adminName, "USER_ADDED", saved.getUsername() + " (" + saved.getRole() + ")");
        return saved;
    }
}
