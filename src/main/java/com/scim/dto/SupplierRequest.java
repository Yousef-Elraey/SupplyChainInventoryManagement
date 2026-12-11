package com.scim.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupplierRequest {
    private String name;
    private String contactPerson;
    private String phone;
    private String email;
}
