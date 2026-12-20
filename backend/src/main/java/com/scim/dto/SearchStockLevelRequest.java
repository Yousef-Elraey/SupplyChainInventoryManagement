package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/** Filters for POST /api/stock/search (stock per product and warehouse). Every field is optional; they are combined with AND. */
@Getter
@Setter
public class SearchStockLevelRequest {
    @Schema(description = "Text in the product name OR product code")
    private String keyword;
    @Schema(description = "Only this product")
    private Long productId;
    @Schema(description = "Only this warehouse")
    private Long warehouseId;
    @Schema(description = "Exact product category (ignores upper/lower case)")
    private String category;
}
