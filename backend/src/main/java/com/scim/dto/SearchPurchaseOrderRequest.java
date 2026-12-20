package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/** Filters for POST /api/purchase-orders/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchPurchaseOrderRequest {
    @Schema(description = "Order status: PENDING, APPROVED, REJECTED, SENT or RECEIVED")
    private String status;
    @Schema(description = "Only orders of this supplier")
    private Long supplierId;
    @Schema(description = "Text in the supplier name")
    private String supplierName;
    @Schema(description = "Text in the username of who created the order")
    private String createdBy;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "Created from this day on (yyyy-MM-dd, included)", example = "2026-12-01")
    private LocalDate createdFrom;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "Created up to this day (yyyy-MM-dd, included)", example = "2026-12-31")
    private LocalDate createdTo;
}
