package com.scim.specification;

import com.scim.model.StockLevel;
import org.springframework.data.jpa.domain.Specification;

public final class StockLevelSpecification {
    private StockLevelSpecification() {
    }

    public static Specification<StockLevel> hasKeyword(String keyword) {
        return Specs.containsAny(keyword, "product.name", "product.code");
    }

    public static Specification<StockLevel> hasProductId(Long productId) {
        return Specs.equal("product.id", productId);
    }

    public static Specification<StockLevel> hasWarehouseId(Long warehouseId) {
        return Specs.equal("warehouse.id", warehouseId);
    }

    public static Specification<StockLevel> hasCategory(String category) {
        return Specs.equalsIgnoreCase("product.category", category);
    }
}
