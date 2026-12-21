package com.scim.service;

import com.scim.dto.MinStockRequest;
import com.scim.dto.ProductRequest;
import com.scim.exception.BadRequestException;
import com.scim.exception.ConflictException;
import com.scim.exception.NotFoundException;
import com.scim.model.Product;
import com.scim.repo.ProductRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchProductRequest;
import com.scim.specification.ProductSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository products;
    private final AuditService audit;

    public Page<Product> list(Pageable pageable) {
        return products.findAll(pageable);
    }

    /** Filtered, sorted and paged products. Only the filters that are filled in are applied (AND). */
    public PageResponse<Product> search(SearchProductRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<Product> specification = Specification.where(ProductSpecification.hasKeyword(request.getKeyword()))
                .and(ProductSpecification.hasName(request.getName()))
                .and(ProductSpecification.hasCode(request.getCode()))
                .and(ProductSpecification.hasCategory(request.getCategory()))
                .and(ProductSpecification.isLowStock(request.getLowStockOnly()));

        return PageResponse.of(products.findAll(specification, pageable));
    }

    /** The categories that are in use, sorted, for filter dropdowns. */
    public List<String> categories() {
        return products.findCategories();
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
