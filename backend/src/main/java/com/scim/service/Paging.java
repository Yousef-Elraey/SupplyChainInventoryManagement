package com.scim.service;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Builds the Pageable for the /search endpoints from page, size, sortBy and direction. */
public final class Paging {
    /** Same limit as spring.data.web.pageable.max-page-size. It is also applied here because plain @RequestParam values are not limited by Spring. */
    public static final int MAX_PAGE_SIZE = 100;

    private Paging() {
    }

    /**
     * @param page      page number, starting at 0 (a negative number becomes 0)
     * @param size      rows per page, from 1 to 100
     * @param sortBy    field name, for example "name" or "product.name" (empty = "id"). An unknown field makes
     *                  Spring Data throw PropertyReferenceException, which GlobalExceptionHandler turns into a 400.
     * @param direction "desc" for descending, anything else for ascending
     */
    public static Pageable of(int page, int size, String sortBy, String direction) {
        String property = (sortBy == null || sortBy.isBlank()) ? "id" : sortBy.trim();
        Sort sort = "desc".equalsIgnoreCase(direction)
                ? Sort.by(property).descending()
                : Sort.by(property).ascending();
        if (!"id".equals(property)) {
            // Tie-breaker: rows with an equal value always come back in the same order, so no row is repeated or lost between pages.
            sort = sort.and(Sort.by("id").ascending());
        }
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), sort);
    }
}
