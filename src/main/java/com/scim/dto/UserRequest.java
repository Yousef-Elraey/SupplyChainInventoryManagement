package com.scim.dto;

import com.scim.model.Role;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserRequest {
    private String username;
    private String password;
    private String fullName;
    private Role role;
}
