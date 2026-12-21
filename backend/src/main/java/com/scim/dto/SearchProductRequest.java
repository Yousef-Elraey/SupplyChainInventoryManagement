package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/** Filters for POST /api/products/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchProductRequest {
    @Schema(description = "Text in the name OR the code (contains, ignores upper/lower case)")
    private String keyword;
    @Schema(description = "Text in the name")
    private String name;
    @Schema(description = "Text in the product code")
    private String code;
    @Schema(description = "Exact category (ignores upper/lower case)")
    private String category;
    @Schema(description = "true = only products whose total stock in all warehouses is below their minimum level")
    private Boolean lowStockOnly;
}
