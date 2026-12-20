package com.scim.service;

import com.scim.dto.OrderRequest;
import com.scim.exception.BadRequestException;
import com.scim.exception.NotFoundException;
import com.scim.model.Product;
import com.scim.model.PurchaseOrder;
import com.scim.model.PurchaseOrderItem;
import com.scim.model.Supplier;
import com.scim.repo.ProductRepository;
import com.scim.repo.PurchaseOrderRepository;
import com.scim.repo.SupplierRepository;
import lombok.RequiredArgsConstructor;
import com.scim.dto.PageResponse;
import com.scim.dto.SearchPurchaseOrderRequest;
import com.scim.specification.PurchaseOrderSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PurchaseOrderService {
    private final PurchaseOrderRepository orders;
    private final SupplierRepository suppliers;
    private final ProductRepository products;
    private final StockService stock;
    private final AuditService audit;

    public Page<PurchaseOrder> list(Pageable pageable) {
        return orders.findAll(pageable);
    }

    /** Filtered, sorted and paged purchase orders. Only the filters that are filled in are applied (AND). */
    public PageResponse<PurchaseOrder> search(SearchPurchaseOrderRequest request, int page, int size, String sortBy, String direction) {
        Pageable pageable = Paging.of(page, size, sortBy, direction);

        Specification<PurchaseOrder> specification = Specification.where(PurchaseOrderSpecification.hasStatus(request.getStatus()))
                .and(PurchaseOrderSpecification.hasSupplierId(request.getSupplierId()))
                .and(PurchaseOrderSpecification.hasSupplierName(request.getSupplierName()))
                .and(PurchaseOrderSpecification.hasCreatedBy(request.getCreatedBy()))
                .and(PurchaseOrderSpecification.createdFrom(request.getCreatedFrom()))
                .and(PurchaseOrderSpecification.createdTo(request.getCreatedTo()));

        return PageResponse.of(orders.findAll(specification, pageable));
    }

    private PurchaseOrder load(Long id) {
        return orders.findById(id).orElseThrow(() -> new NotFoundException("Purchase order not found"));
    }

    private void mustBe(PurchaseOrder po, String... allowed) {
        for (String s : allowed) {
            if (s.equals(po.getStatus())) return;
        }
        throw new BadRequestException("This action is not allowed while the order is " + po.getStatus());
    }

    @Transactional
    public PurchaseOrder create(OrderRequest r, String user) {
        if (r.getSupplierId() == null) throw new BadRequestException("Choose a supplier");
        Supplier supplier = suppliers.findById(r.getSupplierId())
                .orElseThrow(() -> new BadRequestException("Supplier not found"));
        if (r.getItems() == null || r.getItems().isEmpty()) {
            throw new BadRequestException("Add at least one product to the order");
        }

        PurchaseOrder po = new PurchaseOrder();
        po.setSupplier(supplier);
        po.setStatus("PENDING");
        po.setCreatedBy(user);
        po.setCreatedAt(LocalDateTime.now());
        for (OrderRequest.Item it : r.getItems()) {
            if (it.getProductId() == null || it.getQuantity() == null || it.getQuantity() <= 0) {
                throw new BadRequestException("Each item needs a product and a quantity above 0");
            }
            Product p = products.findById(it.getProductId())
                    .orElseThrow(() -> new BadRequestException("Product not found"));
            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setProduct(p);
            item.setQuantity(it.getQuantity());
            po.getItems().add(item);
        }
        PurchaseOrder saved = orders.save(po);
        audit.log(user, "PO_CREATED", "PO-" + saved.getId() + " for " + supplier.getName());
        return saved;
    }

    @Transactional
    public PurchaseOrder approve(Long id, String user) {
        PurchaseOrder po = load(id);
        mustBe(po, "PENDING");
        po.setStatus("APPROVED");
        po.setApprovedBy(user);
        audit.log(user, "PO_APPROVED", "PO-" + po.getId());
        return orders.save(po);
    }

    @Transactional
    public PurchaseOrder reject(Long id, String user) {
        PurchaseOrder po = load(id);
        mustBe(po, "PENDING");
        po.setStatus("REJECTED");
        po.setApprovedBy(user);
        audit.log(user, "PO_REJECTED", "PO-" + po.getId());
        return orders.save(po);
    }

    @Transactional
    public PurchaseOrder send(Long id, String user) {
        PurchaseOrder po = load(id);
        mustBe(po, "APPROVED");
        po.setStatus("SENT");
        audit.log(user, "PO_SENT", "PO-" + po.getId() + " sent to " + po.getSupplier().getName());
        return orders.save(po);
    }

    /** Goods receiving: adds every item of the order to the chosen warehouse. */
    @Transactional
    public PurchaseOrder receive(Long id, Long warehouseId, String user) {
        PurchaseOrder po = load(id);
        mustBe(po, "APPROVED", "SENT");
        if (warehouseId == null) throw new BadRequestException("Choose the warehouse that received the goods");
        for (PurchaseOrderItem item : po.getItems()) {
            stock.change(item.getProduct().getId(), warehouseId, item.getQuantity(), "IN",
                    "Received PO-" + po.getId(), user);
        }
        po.setStatus("RECEIVED");
        audit.log(user, "PO_RECEIVED", "PO-" + po.getId());
        return orders.save(po);
    }
}
