package com.pocket.backend.inventory;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
public class InventoryItem extends BaseEntity {

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StorageLocation storage = StorageLocation.FRIDGE;

    private BigDecimal quantity;
    private String unit;

    /** true = bought for the flat (roommates may use it), false = mine. */
    @Column(nullable = false)
    private boolean shared;

    private LocalDate purchasedOn;
    private LocalDate expiresOn;
    private String notes;

    /** Set when the item is eaten / used up / thrown away; such items leave the active list. */
    private Instant consumedAt;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public StorageLocation getStorage() { return storage; }
    public void setStorage(StorageLocation storage) { this.storage = storage; }

    public BigDecimal getQuantity() { return quantity; }
    public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public boolean isShared() { return shared; }
    public void setShared(boolean shared) { this.shared = shared; }

    public LocalDate getPurchasedOn() { return purchasedOn; }
    public void setPurchasedOn(LocalDate purchasedOn) { this.purchasedOn = purchasedOn; }

    public LocalDate getExpiresOn() { return expiresOn; }
    public void setExpiresOn(LocalDate expiresOn) { this.expiresOn = expiresOn; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Instant getConsumedAt() { return consumedAt; }
    public void setConsumedAt(Instant consumedAt) { this.consumedAt = consumedAt; }
}
