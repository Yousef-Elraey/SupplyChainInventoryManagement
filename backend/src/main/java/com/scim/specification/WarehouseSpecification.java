package com.scim.specification;

import com.scim.model.Warehouse;
import org.springframework.data.jpa.domain.Specification;

public final class WarehouseSpecification {
    private WarehouseSpecification() {
    }

    public static Specification<Warehouse> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "name", "location");
    }

    public static Specification<Warehouse> hasName(String name) {
        return Specs.contains("name", name);
    }

    public static Specification<Warehouse> hasLocation(String location) {
        return Specs.contains("location", location);
    }
}
