package com.scim.service;

import com.scim.dto.SupplierRequest;
import com.scim.exception.BadRequestException;
import com.scim.model.Supplier;
import com.scim.repo.SupplierRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchSupplierRequest;
import com.scim.specification.SupplierSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SupplierService {
    private final SupplierRepository suppliers;
    private final AuditService audit;

    public Page<Supplier> list(Pageable pageable) {
        return suppliers.findAll(pageable);
    }

    /** Filtered, sorted and paged suppliers. Only the filters that are filled in are applied (AND). */
    public PageResponse<Supplier> search(SearchSupplierRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<Supplier> specification = Specification.where(SupplierSpecification.hasKeyword(request.getKeyword()))
                .and(SupplierSpecification.hasName(request.getName()))
                .and(SupplierSpecification.hasPhone(request.getPhone()))
                .and(SupplierSpecification.hasEmail(request.getEmail()));

        return PageResponse.of(suppliers.findAll(specification, pageable));
    }

    @Transactional
    public Supplier add(SupplierRequest r, String username) {
        if (r.getName() == null || r.getName().isBlank()) {
            throw new BadRequestException("Supplier name is required");
        }
        Supplier s = new Supplier();
        s.setName(r.getName().trim());
        s.setContactPerson(r.getContactPerson());
        s.setPhone(r.getPhone());
        s.setEmail(r.getEmail());
        Supplier saved = suppliers.save(s);
        audit.log(username, "SUPPLIER_ADDED", saved.getName());
        return saved;
    }
}
