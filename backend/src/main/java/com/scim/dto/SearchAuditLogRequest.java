package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;

/** Filters for POST /api/audit/search. Every field is optional; the filled-in ones are combined with AND. */
@Getter
@Setter
public class SearchAuditLogRequest {
    @Schema(description = "Text in the username OR the details")
    private String keyword;
    @Schema(description = "Text in the username")
    private String username;
    @Schema(description = "Action name, for example LOGIN (ignores upper/lower case)")
    private String action;
    @Schema(description = "Text in the details")
    private String details;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "From this day on (yyyy-MM-dd, included)", example = "2026-12-01")
    private LocalDate createdFrom;
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    @Schema(description = "Up to this day (yyyy-MM-dd, included)", example = "2026-12-31")
    private LocalDate createdTo;
}
