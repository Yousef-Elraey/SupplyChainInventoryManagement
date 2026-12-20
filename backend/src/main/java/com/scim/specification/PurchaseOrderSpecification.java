package com.scim.specification;

import com.scim.model.PurchaseOrder;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

public final class PurchaseOrderSpecification {
    private PurchaseOrderSpecification() {
    }

    public static Specification<PurchaseOrder> hasStatus(String status) {
        return Specs.equalsIgnoreCase("status", status);
    }

    public static Specification<PurchaseOrder> hasSupplierId(Long supplierId) {
        return Specs.equal("supplier.id", supplierId);
    }

    public static Specification<PurchaseOrder> hasSupplierName(String supplierName) {
        return Specs.contains("supplier.name", supplierName);
    }

    public static Specification<PurchaseOrder> hasCreatedBy(String createdBy) {
        return Specs.contains("createdBy", createdBy);
    }

    public static Specification<PurchaseOrder> createdFrom(LocalDate date) {
        return Specs.onOrAfter("createdAt", date);
    }

    public static Specification<PurchaseOrder> createdTo(LocalDate date) {
        return Specs.onOrBefore("createdAt", date);
    }
}
