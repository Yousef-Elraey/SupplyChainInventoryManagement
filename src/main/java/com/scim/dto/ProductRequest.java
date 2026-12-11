package com.scim.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProductRequest {
    private String code;
    private String name;
    private String category;
    private String unit;
    private Integer minStock;
}
