package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/** Filters for POST /api/warehouses/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchWarehouseRequest {
    @Schema(description = "Text in the name OR the location")
    private String keyword;
    @Schema(description = "Text in the name")
    private String name;
    @Schema(description = "Text in the location")
    private String location;
}
