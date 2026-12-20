package com.scim.repo;

import com.scim.model.StockLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.Optional;

public interface StockLevelRepository extends JpaRepository<StockLevel, Long>, JpaSpecificationExecutor<StockLevel> {
    Optional<StockLevel> findByProductIdAndWarehouseId(Long productId, Long warehouseId);
}
