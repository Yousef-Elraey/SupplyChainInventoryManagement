package com.scim.service;

import com.scim.dto.WarehouseRequest;
import com.scim.exception.BadRequestException;
import com.scim.model.Warehouse;
import com.scim.repo.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class WarehouseService {
    private final WarehouseRepository warehouses;
    private final AuditService audit;

    public List<Warehouse> list() {
        return warehouses.findAll();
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
