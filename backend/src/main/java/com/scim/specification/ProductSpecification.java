package com.scim.specification;

import com.scim.model.Product;
import org.springframework.data.jpa.domain.Specification;

public final class ProductSpecification {
    private ProductSpecification() {
    }

    public static Specification<Product> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "name", "code");
    }

    public static Specification<Product> hasName(String name) {
        return Specs.contains("name", name);
    }

    public static Specification<Product> hasCode(String code) {
        return Specs.contains("code", code);
    }

    public static Specification<Product> hasCategory(String category) {
        return Specs.equalsIgnoreCase("category", category);
    }
}
