package com.scim.controller;

import com.scim.dto.MinStockRequest;
import com.scim.dto.PageResponse;
import com.scim.dto.ProductRequest;
import com.scim.dto.SearchProductRequest;
import com.scim.dto.SearchSupplierRequest;
import com.scim.dto.SearchWarehouseRequest;
import com.scim.dto.SupplierRequest;
import com.scim.dto.WarehouseRequest;
import com.scim.model.Product;
import com.scim.model.Supplier;
import com.scim.model.Warehouse;
import com.scim.service.ProductService;
import com.scim.service.SupplierService;
import com.scim.service.WarehouseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Products, suppliers and warehouses. The controller only checks the role and calls the service. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Catalog", description = "Products, suppliers and warehouses")
public class CatalogController {
    private static final String WAREHOUSE_MANAGER = "hasRole('WAREHOUSE_MANAGER')";
    private static final String PROCUREMENT = "hasAnyRole('PROCUREMENT_EMPLOYEE','PROCUREMENT_MANAGER')";

    private final ProductService productService;
    private final SupplierService supplierService;
    private final WarehouseService warehouseService;

    // ---------- products ----------
    @GetMapping("/products/categories")
    @Operation(summary = "List the product categories",
            description = "The distinct categories in use, sorted: for filter dropdowns. Any logged-in user. Status 200.")
    public ResponseEntity<List<String>> listCategories() {
        return ResponseEntity.ok(productService.categories());
    }

    @GetMapping("/products")
    @Operation(summary = "List products (paged)", description = "Any logged-in user. Status 200.")
    public ResponseEntity<PageResponse<Product>> listProducts(@ParameterObject @PageableDefault(sort = "id") Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(productService.list(pageable)));
    }

    @PostMapping("/products/search")
    @Operation(summary = "Search products (filter, sort, page)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. "
                    + "lowStockOnly=true keeps only products below their minimum stock. "
                    + "sortBy is a product field such as name, code, category or minStock; direction is asc or desc. Status 200.")
    public ResponseEntity<PageResponse<Product>> searchProducts(@ParameterObject SearchProductRequest request,
                                                                @RequestParam(defaultValue = "0") int page,
                                                                @RequestParam(defaultValue = "10") int size,
                                                                @RequestParam(defaultValue = "id") String sortBy,
                                                                @RequestParam(defaultValue = "asc") String direction) {
        return ResponseEntity.ok(productService.search(request, page, size, sortBy, direction));
    }

    @PostMapping("/products")
    @PreAuthorize(WAREHOUSE_MANAGER)
    @Operation(summary = "Add a product", description = "Allowed roles: WAREHOUSE_MANAGER.")
    @ApiResponse(responseCode = "201", description = "Product created")
    public ResponseEntity<Product> addProduct(@RequestBody ProductRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.add(request, authentication.getName()));
    }

    @PutMapping("/products/{id}/min-stock")
    @PreAuthorize(WAREHOUSE_MANAGER)
    @Operation(summary = "Set the minimum stock of a product", description = "Allowed roles: WAREHOUSE_MANAGER. Status 200.")
    public ResponseEntity<Product> setMinStock(@PathVariable Long id, @RequestBody MinStockRequest request, Authentication authentication) {
        return ResponseEntity.ok(productService.setMinStock(id, request, authentication.getName()));
    }

    // ---------- suppliers ----------
    @GetMapping("/suppliers")
    @Operation(summary = "List suppliers (paged)", description = "Any logged-in user. Status 200.")
    public ResponseEntity<PageResponse<Supplier>> listSuppliers(@ParameterObject @PageableDefault(sort = "id") Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(supplierService.list(pageable)));
    }

    @PostMapping("/suppliers/search")
    @Operation(summary = "Search suppliers (filter, sort, page)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. Status 200.")
    public ResponseEntity<PageResponse<Supplier>> searchSuppliers(@ParameterObject SearchSupplierRequest request,
                                                                  @RequestParam(defaultValue = "0") int page,
                                                                  @RequestParam(defaultValue = "10") int size,
                                                                  @RequestParam(defaultValue = "id") String sortBy,
                                                                  @RequestParam(defaultValue = "asc") String direction) {
        return ResponseEntity.ok(supplierService.search(request, page, size, sortBy, direction));
    }

    @PostMapping("/suppliers")
    @PreAuthorize(PROCUREMENT)
    @Operation(summary = "Add a supplier", description = "Allowed roles: PROCUREMENT_EMPLOYEE, PROCUREMENT_MANAGER.")
    @ApiResponse(responseCode = "201", description = "Supplier created")
    public ResponseEntity<Supplier> addSupplier(@RequestBody SupplierRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(supplierService.add(request, authentication.getName()));
    }

    // ---------- warehouses ----------
    @GetMapping("/warehouses")
    @Operation(summary = "List warehouses (paged)", description = "Any logged-in user. Status 200.")
    public ResponseEntity<PageResponse<Warehouse>> listWarehouses(@ParameterObject @PageableDefault(sort = "id") Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(warehouseService.list(pageable)));
    }

    @PostMapping("/warehouses/search")
    @Operation(summary = "Search warehouses (filter, sort, page)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. Status 200.")
    public ResponseEntity<PageResponse<Warehouse>> searchWarehouses(@ParameterObject SearchWarehouseRequest request,
                                                                    @RequestParam(defaultValue = "0") int page,
                                                                    @RequestParam(defaultValue = "10") int size,
                                                                    @RequestParam(defaultValue = "id") String sortBy,
                                                                    @RequestParam(defaultValue = "asc") String direction) {
        return ResponseEntity.ok(warehouseService.search(request, page, size, sortBy, direction));
    }

    @PostMapping("/warehouses")
    @PreAuthorize(WAREHOUSE_MANAGER)
    @Operation(summary = "Add a warehouse", description = "Allowed roles: WAREHOUSE_MANAGER.")
    @ApiResponse(responseCode = "201", description = "Warehouse created")
    public ResponseEntity<Warehouse> addWarehouse(@RequestBody WarehouseRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(warehouseService.add(request, authentication.getName()));
    }
}
