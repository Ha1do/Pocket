package com.pocket.backend.inventory;

import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.inventory.InventoryDtos.InventoryRequest;
import com.pocket.backend.inventory.InventoryDtos.InventoryResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class InventoryService {

    /** Soonest expiry first, items without a date at the end. */
    private static final Comparator<InventoryItem> BY_EXPIRY = Comparator
            .comparing(InventoryItem::getExpiresOn, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(InventoryItem::getName, String.CASE_INSENSITIVE_ORDER);

    private final InventoryItemRepository repository;

    public InventoryService(InventoryItemRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<InventoryResponse> findAll(boolean includeConsumed) {
        List<InventoryItem> items = includeConsumed ? repository.findAll() : repository.findByConsumedAtIsNull();
        return items.stream().sorted(BY_EXPIRY).map(InventoryResponse::from).toList();
    }

    public InventoryResponse create(InventoryRequest request) {
        InventoryItem item = new InventoryItem();
        apply(item, request);
        if (item.getPurchasedOn() == null) {
            item.setPurchasedOn(LocalDate.now());
        }
        return InventoryResponse.from(repository.save(item));
    }

    public InventoryResponse update(Long id, InventoryRequest request) {
        InventoryItem item = load(id);
        apply(item, request);
        return InventoryResponse.from(item);
    }

    public InventoryResponse consume(Long id) {
        InventoryItem item = load(id);
        if (item.getConsumedAt() == null) {
            item.setConsumedAt(Instant.now());
        }
        return InventoryResponse.from(item);
    }

    public InventoryResponse restore(Long id) {
        InventoryItem item = load(id);
        item.setConsumedAt(null);
        return InventoryResponse.from(item);
    }

    public void delete(Long id) {
        repository.delete(load(id));
    }

    private InventoryItem load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Inventory item", id));
    }

    private static void apply(InventoryItem item, InventoryRequest r) {
        item.setName(r.name().strip());
        item.setStorage(r.storage() != null ? r.storage() : StorageLocation.FRIDGE);
        item.setQuantity(r.quantity());
        item.setUnit(blankToNull(r.unit()));
        item.setShared(Boolean.TRUE.equals(r.shared()));
        item.setPurchasedOn(r.purchasedOn());
        item.setExpiresOn(r.expiresOn());
        item.setNotes(blankToNull(r.notes()));
    }
}
