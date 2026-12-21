package com.scim.controller;

import com.scim.dto.LowStockItem;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchStockLevelRequest;
import com.scim.dto.SearchStockMovementRequest;
import com.scim.dto.StockRequest;
import com.scim.model.StockLevel;
import com.scim.model.StockMovement;
import com.scim.service.StockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
@Tag(name = "Stock", description = "Stock levels, low-stock alerts and stock movements")
public class StockController {
    private static final String STOCK_ROLES = "hasAnyRole('WAREHOUSE_EMPLOYEE','WAREHOUSE_MANAGER')";
    private static final String STOCK_ROLES_TEXT = "Allowed roles: WAREHOUSE_EMPLOYEE, WAREHOUSE_MANAGER. Status 200.";
    private static final int MAX_PAGE_SIZE = 100; // same limit as spring.data.web.pageable.max-page-size
    private static final Map<String, String> OK = Map.of("status", "ok");

    private final StockService stockService;

    @GetMapping
    @Operation(summary = "Stock levels per product and warehouse (paged)",
            description = "Any logged-in user. Sort by nested fields too, e.g. sort=product.name,asc. Status 200.")
    public ResponseEntity<PageResponse<StockLevel>> stockLevels(@ParameterObject @PageableDefault(sort = "id") Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(stockService.levels(pageable)));
    }

    @PostMapping("/search")
    @Operation(summary = "Search stock levels (filter, sort, page)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. "
                    + "sortBy can be a nested field such as product.name or warehouse.name. Status 200.")
    public ResponseEntity<PageResponse<StockLevel>> searchStockLevels(@ParameterObject SearchStockLevelRequest request,
                                                                      @RequestParam(defaultValue = "0") int page,
                                                                      @RequestParam(defaultValue = "10") int size,
                                                                      @RequestParam(defaultValue = "id") String sortBy,
                                                                      @RequestParam(defaultValue = "asc") String direction) {
        return ResponseEntity.ok(stockService.searchLevels(request, page, size, sortBy, direction));
    }

    @GetMapping("/low")
    @Operation(summary = "Products below their minimum stock (paged)",
            description = "Any logged-in user. A product is listed when its total over all warehouses is below its "
                    + "minimum level. Ordered by product id. Status 200.")
    public ResponseEntity<PageResponse<LowStockItem>> lowStock(
            @Parameter(description = "Page number, starting at 0") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Items per page (1-100)") @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE));
        return ResponseEntity.ok(PageResponse.of(stockService.lowStock(pageable)));
    }

    @GetMapping("/movements")
    @Operation(summary = "Stock movements (paged, newest first)", description = "Any logged-in user. Status 200.")
    public ResponseEntity<PageResponse<StockMovement>> movements(
            @ParameterObject @PageableDefault(sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(PageResponse.of(stockService.listMovements(pageable)));
    }

    @PostMapping("/movements/search")
    @Operation(summary = "Search stock movements (filter, sort, page; newest first by default)",
            description = "Any logged-in user. Filters are query parameters; empty ones are ignored and the rest are combined with AND. "
                    + "Dates are yyyy-MM-dd and include the whole day. Status 200.")
    public ResponseEntity<PageResponse<StockMovement>> searchMovements(@ParameterObject SearchStockMovementRequest request,
                                                                       @RequestParam(defaultValue = "0") int page,
                                                                       @RequestParam(defaultValue = "10") int size,
                                                                       @RequestParam(defaultValue = "id") String sortBy,
                                                                       @RequestParam(defaultValue = "desc") String direction) {
        return ResponseEntity.ok(stockService.searchMovements(request, page, size, sortBy, direction));
    }

    @PostMapping("/in")
    @PreAuthorize(STOCK_ROLES)
    @Operation(summary = "Receive stock", description = STOCK_ROLES_TEXT)
    public ResponseEntity<Map<String, String>> receive(@RequestBody StockRequest request, Authentication authentication) {
        stockService.receive(request, authentication.getName());
        return ResponseEntity.ok(OK);
    }

    @PostMapping("/out")
    @PreAuthorize(STOCK_ROLES)
    @Operation(summary = "Issue stock", description = STOCK_ROLES_TEXT)
    public ResponseEntity<Map<String, String>> issue(@RequestBody StockRequest request, Authentication authentication) {
        stockService.issue(request, authentication.getName());
        return ResponseEntity.ok(OK);
    }

    @PostMapping("/adjust")
    @PreAuthorize(STOCK_ROLES)
    @Operation(summary = "Set the counted quantity", description = STOCK_ROLES_TEXT)
    public ResponseEntity<Map<String, String>> adjust(@RequestBody StockRequest request, Authentication authentication) {
        stockService.adjust(request, authentication.getName());
        return ResponseEntity.ok(OK);
    }

    @PostMapping("/transfer")
    @PreAuthorize(STOCK_ROLES)
    @Operation(summary = "Transfer stock between warehouses", description = STOCK_ROLES_TEXT)
    public ResponseEntity<Map<String, String>> transfer(@RequestBody StockRequest request, Authentication authentication) {
        stockService.transfer(request, authentication.getName());
        return ResponseEntity.ok(OK);
    }
}
