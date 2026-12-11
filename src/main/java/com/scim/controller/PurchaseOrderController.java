package com.scim.controller;

import com.scim.dto.OrderRequest;
import com.scim.dto.StockRequest;
import com.scim.model.AppUser;
import com.scim.model.PurchaseOrder;
import com.scim.model.Role;
import com.scim.service.PurchaseOrderService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {
    private final PurchaseOrderService orderService;
    private final Auth auth;

    @GetMapping
    public List<PurchaseOrder> list(HttpSession session) {
        auth.require(session);
        return orderService.list();
    }

    @PostMapping
    public PurchaseOrder create(@RequestBody OrderRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.PROCUREMENT_EMPLOYEE, Role.PROCUREMENT_MANAGER);
        return orderService.create(request, user.getUsername());
    }

    @PostMapping("/{id}/approve")
    public PurchaseOrder approve(@PathVariable Long id, HttpSession session) {
        AppUser user = auth.require(session, Role.PROCUREMENT_MANAGER, Role.OWNER);
        return orderService.approve(id, user.getUsername());
    }

    @PostMapping("/{id}/reject")
    public PurchaseOrder reject(@PathVariable Long id, HttpSession session) {
        AppUser user = auth.require(session, Role.PROCUREMENT_MANAGER, Role.OWNER);
        return orderService.reject(id, user.getUsername());
    }

    @PostMapping("/{id}/send")
    public PurchaseOrder send(@PathVariable Long id, HttpSession session) {
        AppUser user = auth.require(session, Role.PROCUREMENT_EMPLOYEE, Role.PROCUREMENT_MANAGER);
        return orderService.send(id, user.getUsername());
    }

    @PostMapping("/{id}/receive")
    public PurchaseOrder receive(@PathVariable Long id, @RequestBody StockRequest request, HttpSession session) {
        AppUser user = auth.require(session, Role.WAREHOUSE_EMPLOYEE, Role.WAREHOUSE_MANAGER);
        return orderService.receive(id, request.getWarehouseId(), user.getUsername());
    }
}
