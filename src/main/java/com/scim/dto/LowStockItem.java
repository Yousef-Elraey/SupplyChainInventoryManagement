package com.scim.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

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
