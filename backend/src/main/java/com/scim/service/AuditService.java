package com.scim.service;

import com.scim.model.AuditLog;
import com.scim.repo.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchAuditLogRequest;
import com.scim.specification.AuditLogSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository repo;

    public void log(String user, String action, String details) {
        String text = details == null ? "" : details;
        AuditLog a = new AuditLog();
        a.setUsername(user);
        a.setAction(action);
        a.setDetails(text.length() > 490 ? text.substring(0, 490) : text);
        a.setCreatedAt(LocalDateTime.now());
        repo.save(a);
    }

    /** One page of the audit log. The controller sorts it newest first by default. */
    public Page<AuditLog> list(Pageable pageable) {
        return repo.findAll(pageable);
    }

    /** Filtered, sorted and paged audit log. Only the filters that are filled in are applied (AND). */
    public PageResponse<AuditLog> search(SearchAuditLogRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<AuditLog> specification = Specification.where(AuditLogSpecification.hasKeyword(request.getKeyword()))
                .and(AuditLogSpecification.hasUsername(request.getUsername()))
                .and(AuditLogSpecification.hasAction(request.getAction()))
                .and(AuditLogSpecification.hasDetails(request.getDetails()))
                .and(AuditLogSpecification.createdFrom(request.getCreatedFrom()))
                .and(AuditLogSpecification.createdTo(request.getCreatedTo()));

        return PageResponse.of(repo.findAll(specification, pageable));
    }
}
