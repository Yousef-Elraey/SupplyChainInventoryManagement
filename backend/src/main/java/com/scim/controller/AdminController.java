package com.scim.controller;

import com.scim.dto.PageResponse;
import com.scim.dto.SearchAuditLogRequest;
import com.scim.dto.SearchUserRequest;
import com.scim.dto.UserRequest;
import com.scim.model.AppUser;
import com.scim.model.AuditLog;
import com.scim.service.AuditService;
import com.scim.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** User accounts, roles and the audit log. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Administration", description = "User accounts, roles and the audit log")
public class AdminController {
    private final UserService userService;
    private final AuditService auditService;

    @GetMapping("/roles")
    @Operation(summary = "List the roles", description = "All roles as {name: label}. Any logged-in user. Status 200.")
    public ResponseEntity<Map<String, String>> roles() {
        return ResponseEntity.ok(userService.roles());
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "List users (paged)", description = "Allowed roles: ADMIN. Status 200.")
    public ResponseEntity<PageResponse<AppUser>> listUsers(@ParameterObject @PageableDefault(sort = "id") Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(userService.list(pageable)));
    }

    @PostMapping("/users/search")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Search users (filter, sort, page)",
            description = "Allowed roles: ADMIN. Filters are query parameters; empty ones are ignored and the rest are combined with AND. Status 200.")
    public ResponseEntity<PageResponse<AppUser>> searchUsers(@ParameterObject SearchUserRequest request,
                                                             @RequestParam(defaultValue = "0") int page,
                                                             @RequestParam(defaultValue = "10") int size,
                                                             @RequestParam(defaultValue = "id") String sortBy,
                                                             @RequestParam(defaultValue = "asc") String direction) {
        return ResponseEntity.ok(userService.search(request, page, size, sortBy, direction));
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create a user", description = "Allowed roles: ADMIN.")
    @ApiResponse(responseCode = "201", description = "User created")
    public ResponseEntity<AppUser> addUser(@RequestBody UserRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(request, authentication.getName()));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete a user",
            description = "Allowed roles: ADMIN. You cannot delete your own account (400). Unknown id: 404. "
                    + "Audit log, orders and stock movements keep the username as text, so history stays intact. "
                    + "The deleted user's token stops working at once.")
    @ApiResponse(responseCode = "204", description = "User deleted")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id, Authentication authentication) {
        userService.delete(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/audit")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','WAREHOUSE_MANAGER')")
    @Operation(summary = "Audit log (paged, newest first)", description = "Allowed roles: OWNER, ADMIN, WAREHOUSE_MANAGER. Status 200.")
    public ResponseEntity<PageResponse<AuditLog>> auditLog(
            @ParameterObject @PageableDefault(sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(auditService.list(pageable)));
    }

    @PostMapping("/audit/search")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','WAREHOUSE_MANAGER')")
    @Operation(summary = "Search the audit log (filter, sort, page; newest first by default)",
            description = "Allowed roles: OWNER, ADMIN, WAREHOUSE_MANAGER. Filters are query parameters; empty ones are ignored "
                    + "and the rest are combined with AND. Dates are yyyy-MM-dd and include the whole day. Status 200.")
    public ResponseEntity<PageResponse<AuditLog>> searchAuditLog(@ParameterObject SearchAuditLogRequest request,
                                                                 @RequestParam(defaultValue = "0") int page,
                                                                 @RequestParam(defaultValue = "10") int size,
                                                                 @RequestParam(defaultValue = "id") String sortBy,
                                                                 @RequestParam(defaultValue = "desc") String direction) {
        return ResponseEntity.ok(auditService.search(request, page, size, sortBy, direction));
    }
}
