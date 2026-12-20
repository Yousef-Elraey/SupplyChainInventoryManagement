package com.scim.specification;

import com.scim.model.StockMovement;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

public final class StockMovementSpecification {
    private StockMovementSpecification() {
    }

    public static Specification<StockMovement> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "product.name", "product.code", "reason");
    }

    public static Specification<StockMovement> hasType(String type) {
        return Specs.equalsIgnoreCase("type", type);
    }

    public static Specification<StockMovement> hasProductId(Long productId) {
        return Specs.equal("product.id", productId);
    }

    public static Specification<StockMovement> hasWarehouseId(Long warehouseId) {
        return Specs.equal("warehouse.id", warehouseId);
    }

    public static Specification<StockMovement> hasPerformedBy(String performedBy) {
        return Specs.contains("performedBy", performedBy);
    }

    public static Specification<StockMovement> createdFrom(LocalDate date) {
        return Specs.onOrAfter("createdAt", date);
    }

    public static Specification<StockMovement> createdTo(LocalDate date) {
        return Specs.onOrBefore("createdAt", date);
    }
}
