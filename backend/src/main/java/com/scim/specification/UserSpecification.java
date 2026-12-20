package com.scim.specification;

import com.scim.model.AppUser;
import com.scim.model.Role;
import org.springframework.data.jpa.domain.Specification;

public final class UserSpecification {
    private UserSpecification() {
    }

    public static Specification<AppUser> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "username", "fullName");
    }

    public static Specification<AppUser> hasUsername(String username) {
        return Specs.contains("username", username);
    }

    public static Specification<AppUser> hasFullName(String fullName) {
        return Specs.contains("fullName", fullName);
    }

    public static Specification<AppUser> hasRole(Role role) {
        return Specs.equal("role", role);
    }
}
