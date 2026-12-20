package com.scim.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.data.domain.Page;

import java.util.List;

/** One page of a list endpoint. Page numbers start at 0. */
public record PageResponse<T>(
        @Schema(description = "The items on this page") List<T> content,
        @Schema(description = "Page number, starting at 0") int page,
        @Schema(description = "Requested page size") int size,
        @Schema(description = "Number of items in all pages together") long totalElements,
        @Schema(description = "Number of pages") int totalPages,
        @Schema(description = "True if this is the first page") boolean first,
        @Schema(description = "True if this is the last page") boolean last) {

    public static <T> PageResponse<T> of(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isFirst(),
                page.isLast());
    }
}
