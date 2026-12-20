package com.scim.specification;

import com.scim.model.Supplier;
import org.springframework.data.jpa.domain.Specification;

public final class SupplierSpecification {
    private SupplierSpecification() {
    }

    public static Specification<Supplier> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "name", "contactPerson", "phone", "email");
    }

    public static Specification<Supplier> hasName(String name) {
        return Specs.contains("name", name);
    }

    public static Specification<Supplier> hasPhone(String phone) {
        return Specs.contains("phone", phone);
    }

    public static Specification<Supplier> hasEmail(String email) {
        return Specs.contains("email", email);
    }
}
