package com.scim.service;

import com.scim.dto.LowStockItem;
import com.scim.dto.StockRequest;
import com.scim.exception.BadRequestException;
import com.scim.model.Product;
import com.scim.model.StockLevel;
import com.scim.model.StockMovement;
import com.scim.model.Warehouse;
import com.scim.repo.ProductRepository;
import com.scim.repo.StockLevelRepository;
import com.scim.repo.StockMovementRepository;
import com.scim.repo.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchStockLevelRequest;
import com.scim.dto.SearchStockMovementRequest;
import com.scim.specification.StockLevelSpecification;
import com.scim.specification.StockMovementSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StockService {
    private final StockLevelRepository levels;
    private final StockMovementRepository movements;
    private final ProductRepository products;
    private final WarehouseRepository warehouses;
    private final AuditService audit;

    public Page<StockLevel> levels(Pageable pageable) {
        return levels.findAll(pageable);
    }

    public Page<StockMovement> listMovements(Pageable pageable) {
        return movements.findAll(pageable);
    }

    /** Filtered, sorted and paged stock levels. Only the filters that are filled in are applied (AND). */
    public PageResponse<StockLevel> searchLevels(SearchStockLevelRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<StockLevel> specification = Specification.where(StockLevelSpecification.hasKeyword(request.getKeyword()))
                .and(StockLevelSpecification.hasProductId(request.getProductId()))
                .and(StockLevelSpecification.hasWarehouseId(request.getWarehouseId()))
                .and(StockLevelSpecification.hasCategory(request.getCategory()));

        return PageResponse.of(levels.findAll(specification, pageable));
    }

    /** Filtered, sorted and paged stock movements. Only the filters that are filled in are applied (AND). */
    public PageResponse<StockMovement> searchMovements(SearchStockMovementRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<StockMovement> specification = Specification.where(StockMovementSpecification.hasKeyword(request.getKeyword()))
                .and(StockMovementSpecification.hasType(request.getType()))
                .and(StockMovementSpecification.hasProductId(request.getProductId()))
                .and(StockMovementSpecification.hasWarehouseId(request.getWarehouseId()))
                .and(StockMovementSpecification.hasPerformedBy(request.getPerformedBy()))
                .and(StockMovementSpecification.createdFrom(request.getCreatedFrom()))
                .and(StockMovementSpecification.createdTo(request.getCreatedTo()));

        return PageResponse.of(movements.findAll(specification, pageable));
    }

    /** Changes the quantity of one product in one warehouse and records the movement. */
    @Transactional
    public void change(Long productId, Long warehouseId, int delta, String type, String reason, String user) {
        if (productId == null) throw new BadRequestException("Choose a product");
        if (warehouseId == null) throw new BadRequestException("Choose a warehouse");
        Product p = products.findById(productId).orElseThrow(() -> new BadRequestException("Product not found"));
        Warehouse w = warehouses.findById(warehouseId).orElseThrow(() -> new BadRequestException("Warehouse not found"));

        StockLevel level = levels.findByProductIdAndWarehouseId(productId, warehouseId).orElse(null);
        if (level == null) {
            level = new StockLevel();
            level.setProduct(p);
            level.setWarehouse(w);
            level.setQuantity(0);
        }
        int newQuantity = level.getQuantity() + delta;
        if (newQuantity < 0) {
            throw new BadRequestException("Not enough stock of " + p.getName() + " in " + w.getName()
                    + " (available: " + level.getQuantity() + ")");
        }
        level.setQuantity(newQuantity);
        levels.save(level);

        String note = reason == null ? "" : reason;
        StockMovement m = new StockMovement();
        m.setProduct(p);
        m.setWarehouse(w);
        m.setType(type);
        m.setQuantity(delta);
        m.setReason(note);
        m.setPerformedBy(user);
        m.setCreatedAt(LocalDateTime.now());
        movements.save(m);

        audit.log(user, "STOCK_" + type, p.getName() + " @ " + w.getName() + ": " + (delta > 0 ? "+" : "") + delta
                + (note.isEmpty() ? "" : " (" + note + ")"));
    }

    private int positive(Integer quantity) {
        if (quantity == null || quantity <= 0) throw new BadRequestException("Quantity must be greater than 0");
        return quantity;
    }

    @Transactional
    public void receive(StockRequest r, String user) {
        change(r.getProductId(), r.getWarehouseId(), positive(r.getQuantity()), "IN", r.getReason(), user);
    }

    @Transactional
    public void issue(StockRequest r, String user) {
        change(r.getProductId(), r.getWarehouseId(), -positive(r.getQuantity()), "OUT", r.getReason(), user);
    }

    /** The quantity in the request is the counted quantity; the system works out the difference. */
    @Transactional
    public void adjust(StockRequest r, String user) {
        if (r.getQuantity() == null || r.getQuantity() < 0) {
            throw new BadRequestException("Counted quantity cannot be negative");
        }
        if (r.getReason() == null || r.getReason().isBlank()) {
            throw new BadRequestException("Write a reason for the adjustment");
        }
        if (r.getProductId() == null || r.getWarehouseId() == null) {
            throw new BadRequestException("Choose a product and a warehouse");
        }
        int current = levels.findByProductIdAndWarehouseId(r.getProductId(), r.getWarehouseId())
                .map(StockLevel::getQuantity).orElse(0);
        change(r.getProductId(), r.getWarehouseId(), r.getQuantity() - current, "ADJUST", r.getReason(), user);
    }

    @Transactional
    public void transfer(StockRequest r, String user) {
        int qty = positive(r.getQuantity());
        if (r.getWarehouseId() == null || r.getToWarehouseId() == null) {
            throw new BadRequestException("Choose both warehouses");
        }
        if (r.getWarehouseId().equals(r.getToWarehouseId())) {
            throw new BadRequestException("Choose two different warehouses");
        }
        change(r.getProductId(), r.getWarehouseId(), -qty, "TRANSFER_OUT", r.getReason(), user);
        change(r.getProductId(), r.getToWarehouseId(), qty, "TRANSFER_IN", r.getReason(), user);
    }

    /** One page of the low-stock report (products in id order). */
    public Page<LowStockItem> lowStock(Pageable pageable) {
        List<LowStockItem> all = findLowStock();
        int from = (int) Math.min(pageable.getOffset(), all.size());
        int to = Math.min(from + pageable.getPageSize(), all.size());
        return new PageImpl<>(all.subList(from, to), pageable, all.size());
    }

    /** Products whose total quantity (all warehouses) is below the minimum level. */
    private List<LowStockItem> findLowStock() {
        Map<Long, Integer> totals = new HashMap<>();
        for (StockLevel l : levels.findAll()) {
            totals.merge(l.getProduct().getId(), l.getQuantity(), Integer::sum);
        }
        List<LowStockItem> result = new ArrayList<>();
        for (Product p : products.findAll(Sort.by("id"))) {
            int total = totals.getOrDefault(p.getId(), 0);
            if (total < p.getMinStock()) {
                // simple rule: order enough to reach twice the minimum level
                int suggested = Math.max(p.getMinStock() * 2 - total, p.getMinStock());
                result.add(new LowStockItem(p.getId(), p.getCode(), p.getName(), total, p.getMinStock(), suggested));
            }
        }
        return result;
    }
}
