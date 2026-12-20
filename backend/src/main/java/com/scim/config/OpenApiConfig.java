package com.scim.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * API documentation shown in Swagger UI (/swagger-ui.html) and served as JSON at /v3/api-docs.
 * Every endpoint is marked as needing the bearer token, except the ones that opt out (login).
 */
@Configuration
public class OpenApiConfig {
    public static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Supply Chain & Inventory Management API")
                        .version("1.0.0")
                        .description("""
                                REST API of the inventory platform.

                                **How to authenticate:** call `POST /api/login` with a username and password, copy the \
                                `token` from the response, click **Authorize** and paste it. Other clients send it as \
                                `Authorization: Bearer <token>`.

                                **Pagination:** list endpoints accept `page` (starts at 0), `size` (default 20, max 100) \
                                and `sort` (for example `sort=name,asc`) and return \
                                `{content, page, size, totalElements, totalPages, first, last}`.

                                **Errors** are returned as `{"message": "..."}` with the matching HTTP status \
                                (400, 401, 403, 404, 409).
                                """))
                .components(new Components().addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                        .name(BEARER_SCHEME)
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME));
    }
}
