package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/** Filters for POST /api/suppliers/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchSupplierRequest {
    @Schema(description = "Text in the name, contact person, phone OR email")
    private String keyword;
    @Schema(description = "Text in the name")
    private String name;
    @Schema(description = "Text in the phone number")
    private String phone;
    @Schema(description = "Text in the email address")
    private String email;
}
