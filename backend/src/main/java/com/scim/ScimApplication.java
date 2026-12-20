package com.scim;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

// Login is done by AuthService + JWT, so Spring Boot's default in-memory user (and its generated password) is not wanted.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class ScimApplication {
    public static void main(String[] args) {
        SpringApplication.run(ScimApplication.class, args);
    }
}
