package com.scim.model;

import lombok.Getter;

/** The roles of the system. Each user has exactly one role. */
@Getter
public enum Role {
    OWNER("Business owner"),
    WAREHOUSE_MANAGER("Warehouse manager"),
    WAREHOUSE_EMPLOYEE("Warehouse employee"),
    PROCUREMENT_MANAGER("Procurement manager"),
    PROCUREMENT_EMPLOYEE("Procurement employee"),
    ADMIN("System administrator");

    private final String label;

    Role(String label) {
        this.label = label;
    }
}
