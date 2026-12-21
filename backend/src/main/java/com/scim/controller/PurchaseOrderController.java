package com.scim.controller;

import com.scim.dto.OrderRequest;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchPurchaseOrderRequest;
import com.scim.dto.StockRequest;
import com.scim.model.PurchaseOrder;
import com.scim.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
@Tag(name = "Purchase orders", description = "Create, approve, send and receive purchase orders")
public class PurchaseOrderController {
    private final PurchaseOrderService orderService;

    @GetMapping
    @Operation(summary = "List purchase orders (paged, newest first)", description = "Any logged-in user. Status 200.")
    public ResponseEntity<PageResponse<PurchaseOrder>> list(
            @ParameterObject @PageableDefault(sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(orderService.list(pageable)));
    }

    @PostMapping("/search")
    @Operation(summary = "Search purchase orders (filter, sort, page; newest first by default)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. "
                    + "sortBy can be a nested field such as supplier.name. Dates are yyyy-MM-dd and include the whole day. Status 200.")
    public ResponseEntity<PageResponse<PurchaseOrder>> search(@ParameterObject SearchPurchaseOrderRequest request,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "10") int size,
                                                              @RequestParam(defaultValue = "id") String sortBy,
                                                              @RequestParam(defaultValue = "desc") String direction) {
        return ResponseEntity.ok(orderService.search(request, page, size, sortBy, direction));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('PROCUREMENT_EMPLOYEE','PROCUREMENT_MANAGER')")
    @Operation(summary = "Create a purchase order", description = "Allowed roles: PROCUREMENT_EMPLOYEE, PROCUREMENT_MANAGER.")
    @ApiResponse(responseCode = "201", description = "Purchase order created")
    public ResponseEntity<PurchaseOrder> create(@RequestBody OrderRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(request, authentication.getName()));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('PROCUREMENT_MANAGER','OWNER')")
    @Operation(summary = "Approve a pending order", description = "Allowed roles: PROCUREMENT_MANAGER, OWNER. Status 200.")
    public ResponseEntity<PurchaseOrder> approve(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(orderService.approve(id, authentication.getName()));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('PROCUREMENT_MANAGER','OWNER')")
    @Operation(summary = "Reject a pending order", description = "Allowed roles: PROCUREMENT_MANAGER, OWNER. Status 200.")
    public ResponseEntity<PurchaseOrder> reject(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(orderService.reject(id, authentication.getName()));
    }

    @PostMapping("/{id}/send")
    @PreAuthorize("hasAnyRole('PROCUREMENT_EMPLOYEE','PROCUREMENT_MANAGER')")
    @Operation(summary = "Send an approved order to the supplier", description = "Allowed roles: PROCUREMENT_EMPLOYEE, PROCUREMENT_MANAGER. Status 200.")
    public ResponseEntity<PurchaseOrder> send(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(orderService.send(id, authentication.getName()));
    }

    @PostMapping("/{id}/receive")
    @PreAuthorize("hasAnyRole('WAREHOUSE_EMPLOYEE','WAREHOUSE_MANAGER')")
    @Operation(summary = "Receive the goods of an order into a warehouse", description = "Allowed roles: WAREHOUSE_EMPLOYEE, WAREHOUSE_MANAGER. Status 200.")
    public ResponseEntity<PurchaseOrder> receive(@PathVariable Long id, @RequestBody StockRequest request, Authentication authentication) {
        return ResponseEntity.ok(orderService.receive(id, request.getWarehouseId(), authentication.getName()));
    }
}
