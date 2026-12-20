package com.scim.specification;

import com.scim.model.AuditLog;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

public final class AuditLogSpecification {
    private AuditLogSpecification() {
    }

    public static Specification<AuditLog> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "username", "details");
    }

    public static Specification<AuditLog> hasUsername(String username) {
        return Specs.contains("username", username);
    }

    public static Specification<AuditLog> hasAction(String action) {
        return Specs.equalsIgnoreCase("action", action);
    }

    public static Specification<AuditLog> hasDetails(String details) {
        return Specs.contains("details", details);
    }

    public static Specification<AuditLog> createdFrom(LocalDate date) {
        return Specs.onOrAfter("createdAt", date);
    }

    public static Specification<AuditLog> createdTo(LocalDate date) {
        return Specs.onOrBefore("createdAt", date);
    }
}
