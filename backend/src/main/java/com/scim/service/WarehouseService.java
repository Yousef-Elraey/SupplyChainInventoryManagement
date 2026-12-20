package com.scim.service;

import com.scim.dto.WarehouseRequest;
import com.scim.exception.BadRequestException;
import com.scim.model.Warehouse;
import com.scim.repo.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchWarehouseRequest;
import com.scim.specification.WarehouseSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class WarehouseService {
    private final WarehouseRepository warehouses;
    private final AuditService audit;

    public Page<Warehouse> list(Pageable pageable) {
        return warehouses.findAll(pageable);
    }

    /** Filtered, sorted and paged warehouses. Only the filters that are filled in are applied (AND). */
    public PageResponse<Warehouse> search(SearchWarehouseRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<Warehouse> specification = Specification.where(WarehouseSpecification.hasKeyword(request.getKeyword()))
                .and(WarehouseSpecification.hasName(request.getName()))
                .and(WarehouseSpecification.hasLocation(request.getLocation()));

        return PageResponse.of(warehouses.findAll(specification, pageable));
    }

    @Transactional
    public Warehouse add(WarehouseRequest r, String username) {
        if (r.getName() == null || r.getName().isBlank()) {
            throw new BadRequestException("Warehouse name is required");
        }
        Warehouse w = new Warehouse();
        w.setName(r.getName().trim());
        w.setLocation(r.getLocation());
        Warehouse saved = warehouses.save(w);
        audit.log(username, "WAREHOUSE_ADDED", saved.getName());
        return saved;
    }
}
