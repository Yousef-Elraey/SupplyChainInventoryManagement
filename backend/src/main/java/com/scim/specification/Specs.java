package com.scim.specification;

import jakarta.persistence.criteria.From;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;

/**
 * Small building blocks for the XxxSpecification classes.
 *
 * Every method returns null when the value is null or blank. A null specification means "no filter", so
 * Specification.where(a).and(b).and(c) simply skips the filters the user did not fill in.
 *
 * An attribute is the Java field name, with dots to go through a relation: "name", "product.code", "supplier.name".
 */
public final class Specs {
    private static final char ESCAPE = '\\';

    private Specs() {
    }

    /** Case-insensitive "contains" on one attribute. */
    public static <T> Specification<T> contains(String attribute, String value) {
        if (isBlank(value)) {
            return null;
        }
        String pattern = likePattern(value);
        return (root, query, cb) -> cb.like(cb.lower(Specs.<String>path(root, attribute)), pattern, ESCAPE);
    }

    /** Case-insensitive "contains" on any of the attributes (OR): one search box over several columns. */
    public static <T> Specification<T> containsAny(String value, String... attributes) {
        if (isBlank(value)) {
            return null;
        }
        String pattern = likePattern(value);
        return (root, query, cb) -> {
            Predicate[] predicates = Arrays.stream(attributes)
                    .map(attribute -> cb.like(cb.lower(Specs.<String>path(root, attribute)), pattern, ESCAPE))
                    .toArray(Predicate[]::new);
            return cb.or(predicates);
        };
    }

    /** Text that must match completely, ignoring upper/lower case (a status, a category, an action name). */
    public static <T> Specification<T> equalsIgnoreCase(String attribute, String value) {
        if (isBlank(value)) {
            return null;
        }
        String wanted = value.trim().toLowerCase();
        return (root, query, cb) -> cb.equal(cb.lower(Specs.<String>path(root, attribute)), wanted);
    }

    /** Exact match for ids, enums and numbers. */
    public static <T> Specification<T> equal(String attribute, Object value) {
        if (value == null) {
            return null;
        }
        return (root, query, cb) -> cb.equal(Specs.<Object>path(root, attribute), value);
    }

    /** The date-time attribute is on or after the start of this day. */
    public static <T> Specification<T> onOrAfter(String attribute, LocalDate date) {
        if (date == null) {
            return null;
        }
        LocalDateTime start = date.atStartOfDay();
        return (root, query, cb) -> cb.greaterThanOrEqualTo(Specs.<LocalDateTime>path(root, attribute), start);
    }

    /** The date-time attribute is on or before the end of this day. */
    public static <T> Specification<T> onOrBefore(String attribute, LocalDate date) {
        if (date == null) {
            return null;
        }
        LocalDateTime endExclusive = date.plusDays(1).atStartOfDay();
        return (root, query, cb) -> cb.lessThan(Specs.<LocalDateTime>path(root, attribute), endExclusive);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    /** %text% for LIKE. The user's own % and _ are escaped, so they are searched for as normal characters. */
    private static String likePattern(String value) {
        String escaped = value.trim().toLowerCase()
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    @SuppressWarnings("unchecked")
    private static <X> Path<X> path(From<?, ?> from, String attribute) {
        Path<?> path = from;
        for (String part : attribute.split("\\.")) {
            path = path.get(part);
        }
        return (Path<X>) path;
    }
}
