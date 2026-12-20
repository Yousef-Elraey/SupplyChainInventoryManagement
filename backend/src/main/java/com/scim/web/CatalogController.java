package com.scim.web;

import com.scim.dto.MinStockRequest;
import com.scim.dto.ProductRequest;
import com.scim.dto.SupplierRequest;
import com.scim.dto.WarehouseRequest;
import com.scim.model.AppUser;
import com.scim.model.Product;
import com.scim.model.Role;
import com.scim.model.Supplier;
import com.scim.model.Warehouse;
import com.scim.service.ProductService;
import com.scim.service.SupplierService;
import com.scim.service.WarehouseService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Products, suppliers and warehouses. The controller only checks the role and calls the service. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {
    private final ProductService productService;
    private final SupplierService supplierService;
    private final WarehouseService warehouseService;
    private final Auth auth;

    // ---------- products ----------
    @GetMapping("/products")
    public List<Product> listProducts(HttpSession session) {
        auth.require(session);
        return productService.list();
    }

    @PostMapping("/products")
    public Product addProduct(@RequestBody ProductRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.WAREHOUSE_MANAGER);
        return productService.add(request, user.getUsername());
    }

    @PutMapping("/products/{id}/min-stock")
    public Product setMinStock(@PathVariable Long id, @RequestBody MinStockRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.WAREHOUSE_MANAGER);
        return productService.setMinStock(id, request, user.getUsername());
    }

    // ---------- suppliers ----------
    @GetMapping("/suppliers")
    public List<Supplier> listSuppliers(HttpSession session) {
        auth.require(session);
        return supplierService.list();
    }

    @PostMapping("/suppliers")
    public Supplier addSupplier(@RequestBody SupplierRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.PROCUREMENT_EMPLOYEE, Role.PROCUREMENT_MANAGER);
        return supplierService.add(request, user.getUsername());
    }

    // ---------- warehouses ----------
    @GetMapping("/warehouses")
    public List<Warehouse> listWarehouses(HttpSession session) {
        auth.require(session);
        return warehouseService.list();
    }

    @PostMapping("/warehouses")
    public Warehouse addWarehouse(@RequestBody WarehouseRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.WAREHOUSE_MANAGER);
        return warehouseService.add(request, user.getUsername());
    }
}
