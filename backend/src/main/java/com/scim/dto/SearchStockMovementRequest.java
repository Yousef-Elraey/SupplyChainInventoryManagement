package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/** Filters for POST /api/stock/movements/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchStockMovementRequest {
    @Schema(description = "Text in the product name, product code OR reason")
    private String keyword;
    @Schema(description = "Movement type: IN, OUT, ADJUST, TRANSFER_OUT or TRANSFER_IN")
    private String type;
    @Schema(description = "Only this product")
    private Long productId;
    @Schema(description = "Only this warehouse")
    private Long warehouseId;
    @Schema(description = "Text in the username of who made the movement")
    private String performedBy;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "From this day on (yyyy-MM-dd, included)", example = "2026-12-01")
    private LocalDate createdFrom;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "Up to this day (yyyy-MM-dd, included)", example = "2026-12-31")
    private LocalDate createdTo;
}
