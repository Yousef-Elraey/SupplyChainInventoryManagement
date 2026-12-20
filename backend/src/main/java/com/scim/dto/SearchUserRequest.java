package com.scim.dto;

import com.scim.model.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

/** Filters for POST /api/users/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchUserRequest {
    @Schema(description = "Text in the username OR the full name")
    private String keyword;
    @Schema(description = "Text in the username")
    private String username;
    @Schema(description = "Text in the full name")
    private String fullName;
    @Schema(description = "Only users with this role")
    private Role role;
}
