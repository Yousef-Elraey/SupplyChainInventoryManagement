package com.scim.service;

import com.scim.dto.SupplierRequest;
import com.scim.exception.BadRequestException;
import com.scim.model.Supplier;
import com.scim.repo.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SupplierService {
    private final SupplierRepository suppliers;
    private final AuditService audit;

    public List<Supplier> list() {
        return suppliers.findAll();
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
