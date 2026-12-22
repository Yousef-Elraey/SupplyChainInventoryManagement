package com.scim.service;

import com.scim.dto.UserRequest;
import com.scim.exception.BadRequestException;
import com.scim.exception.ConflictException;
import com.scim.exception.NotFoundException;
import com.scim.model.AppUser;
import com.scim.model.Role;
import com.scim.repo.AppUserRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchUserRequest;
import com.scim.specification.UserSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {
    private final AppUserRepository users;
    private final AuditService audit;
    private final PasswordEncoder passwordEncoder;

    public Page<AppUser> list(Pageable pageable) {
        return users.findAll(pageable);
    }

    /** Filtered, sorted and paged users. Only the filters that are filled in are applied (AND). */
    public PageResponse<AppUser> search(SearchUserRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<AppUser> specification = Specification.where(UserSpecification.hasKeyword(request.getKeyword()))
                .and(UserSpecification.hasUsername(request.getUsername()))
                .and(UserSpecification.hasFullName(request.getFullName()))
                .and(UserSpecification.hasRole(request.getRole()));

        return PageResponse.of(users.findAll(specification, pageable));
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
        u.setPasswordHash(passwordEncoder.encode(r.getPassword()));
        u.setFullName(r.getFullName() == null || r.getFullName().isBlank() ? username : r.getFullName().trim());
        u.setRole(r.getRole());
        AppUser saved = users.save(u);
        audit.log(adminName, "USER_ADDED", saved.getUsername() + " (" + saved.getRole() + ")");
        return saved;
    }

    /**
     * Deletes an account. History is kept: the audit log, orders and stock movements store the username as plain
     * text, so nothing else points at the user row. The token of a deleted user is refused by JwtAuthenticationFilter.
     */
    @Transactional
    public void delete(Long id, String adminName) {
        AppUser user = users.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        if (user.getUsername().equals(adminName)) {
            throw new BadRequestException("You cannot delete your own account");
        }
        users.delete(user);
        audit.log(adminName, "USER_DELETED", user.getUsername() + " (" + user.getRole() + ")");
    }
}
