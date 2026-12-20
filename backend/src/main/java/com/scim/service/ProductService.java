package com.scim.service;

import com.scim.dto.MinStockRequest;
import com.scim.dto.ProductRequest;
import com.scim.exception.BadRequestException;
import com.scim.exception.ConflictException;
import com.scim.exception.NotFoundException;
import com.scim.model.Product;
import com.scim.repo.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository products;
    private final AuditService audit;

    public List<Product> list() {
        return products.findAll();
    }

    @Transactional
    public Product add(ProductRequest r, String username) {
        if (r.getCode() == null || r.getCode().isBlank() || r.getName() == null || r.getName().isBlank()) {
            throw new BadRequestException("Product code and name are required");
        }
        int min = r.getMinStock() == null ? 0 : r.getMinStock();
        if (min < 0) {
            throw new BadRequestException("Minimum stock cannot be negative");
        }
        String code = r.getCode().trim();
        if (products.existsByCode(code)) {
            throw new ConflictException("A product with this code already exists");
        }
        Product p = new Product();
        p.setCode(code);
        p.setName(r.getName().trim());
        p.setCategory(r.getCategory());
        p.setUnit(r.getUnit());
        p.setMinStock(min);
        Product saved = products.save(p);
        audit.log(username, "PRODUCT_ADDED", saved.getCode() + " - " + saved.getName());
        return saved;
    }

    @Transactional
    public Product setMinStock(Long id, MinStockRequest r, String username) {
        if (r.getMinStock() == null || r.getMinStock() < 0) {
            throw new BadRequestException("Enter a minimum stock of 0 or more");
        }
        Product p = products.findById(id).orElseThrow(() -> new NotFoundException("Product not found"));
        p.setMinStock(r.getMinStock());
        audit.log(username, "MIN_STOCK_SET", p.getName() + " -> " + r.getMinStock());
        return products.save(p);
    }
}
