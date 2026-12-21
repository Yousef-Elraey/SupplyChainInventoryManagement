package com.scim.specification;

import com.scim.model.Product;
import com.scim.model.StockLevel;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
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

    /**
     * Only when lowStockOnly is true: products whose total quantity over all warehouses is below their minimum level.
     * Same rule as StockService.lowStock(). A product with no stock rows counts as 0. Null or false = no filter.
     */
    public static Specification<Product> isLowStock(Boolean lowStockOnly) {
        if (!Boolean.TRUE.equals(lowStockOnly)) {
            return null;
        }
        return (root, query, cb) -> {
            // SELECT COALESCE(SUM(s.quantity), 0) FROM stock_level s WHERE s.product = <this product>
            Subquery<Long> total = query.subquery(Long.class);
            Root<StockLevel> level = total.from(StockLevel.class);
            total.select(cb.coalesce(cb.sumAsLong(level.<Integer>get("quantity")), 0L))
                    .where(cb.equal(level.get("product"), root));
            return cb.lessThan(total, root.<Integer>get("minStock").as(Long.class));
        };
    }
}
