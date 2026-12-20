package com.scim.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

/** One row of the low-stock alert list. */
@Getter
@AllArgsConstructor
public class LowStockItem {
    private final Long productId;
    private final String code;
    private final String name;
    private final int total;
    private final int minStock;
    private final int suggestedReorder;
}
