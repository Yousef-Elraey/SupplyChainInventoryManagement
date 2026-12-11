package com.scim.controller;

import com.scim.dto.LowStockItem;
import com.scim.dto.StockRequest;
import com.scim.model.AppUser;
import com.scim.model.Role;
import com.scim.model.StockLevel;
import com.scim.model.StockMovement;
import com.scim.service.StockService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
public class StockController {
    private static final Role[] STOCK_ROLES = {Role.WAREHOUSE_EMPLOYEE, Role.WAREHOUSE_MANAGER};
    private static final Map<String, String> OK = Map.of("status", "ok");

    private final StockService stockService;
    private final Auth auth;

    @GetMapping
    public List<StockLevel> stockLevels(HttpSession session) {
        auth.require(session);
        return stockService.levels();
    }

    @GetMapping("/low")
    public List<LowStockItem> lowStock(HttpSession session) {
        auth.require(session);
        return stockService.lowStock();
    }

    @GetMapping("/movements")
    public List<StockMovement> recentMovements(HttpSession session) {
        auth.require(session);
        return stockService.recentMovements();
    }

    @PostMapping("/in")
    public Map<String, String> receive(@RequestBody StockRequest request, HttpSession session) {
        AppUser user = auth.require(session, STOCK_ROLES);
        stockService.receive(request, user.getUsername());
        return OK;
    }

    @PostMapping("/out")
    public Map<String, String> issue(@RequestBody StockRequest request, HttpSession session) {
        AppUser user = auth.require(session, STOCK_ROLES);
        stockService.issue(request, user.getUsername());
        return OK;
    }

    @PostMapping("/adjust")
    public Map<String, String> adjust(@RequestBody StockRequest request, HttpSession session) {
        AppUser user = auth.require(session, STOCK_ROLES);
        stockService.adjust(request, user.getUsername());
        return OK;
    }

    @PostMapping("/transfer")
    public Map<String, String> transfer(@RequestBody StockRequest request, HttpSession session) {
        AppUser user = auth.require(session, STOCK_ROLES);
        stockService.transfer(request, user.getUsername());
        return OK;
    }
}
