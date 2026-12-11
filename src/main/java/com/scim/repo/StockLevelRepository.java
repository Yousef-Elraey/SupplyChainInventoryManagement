package com.scim.repo;

import com.scim.model.StockLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface StockLevelRepository extends JpaRepository<StockLevel, Long> {
    Optional<StockLevel> findByProductIdAndWarehouseId(Long productId, Long warehouseId);
}
