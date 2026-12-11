package com.scim.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StockRequest {
    private Long productId;
    private Long warehouseId;
    private Long toWarehouseId;
    private Integer quantity;
    private String reason;
}
