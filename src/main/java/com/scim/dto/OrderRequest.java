package com.scim.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class OrderRequest {
    private Long supplierId;
    private List<Item> items;

    @Getter
    @Setter
    public static class Item {
        private Long productId;
        private Integer quantity;
    }
}
