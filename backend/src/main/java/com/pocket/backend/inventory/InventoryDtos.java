package com.pocket.backend.inventory;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public final class InventoryDtos {

    private InventoryDtos() {
    }

    public record InventoryRequest(
            @NotBlank(message = "Name is required") @Size(max = 200) String name,
            StorageLocation storage,
            @DecimalMin(value = "0", message = "Quantity can't be negative")
            @Digits(integer = 8, fraction = 2) BigDecimal quantity,
            @Size(max = 20) String unit,
            Boolean shared,
            LocalDate purchasedOn,
            LocalDate expiresOn,
            @Size(max = 5000) String notes
    ) {
    }

    public record InventoryResponse(
            Long id,
            String name,
            StorageLocation storage,
            BigDecimal quantity,
            String unit,
            boolean shared,
            LocalDate purchasedOn,
            LocalDate expiresOn,
            String notes,
            Instant consumedAt,
            Instant createdAt
    ) {
        static InventoryResponse from(InventoryItem i) {
            return new InventoryResponse(i.getId(), i.getName(), i.getStorage(), i.getQuantity(), i.getUnit(),
                    i.isShared(), i.getPurchasedOn(), i.getExpiresOn(), i.getNotes(),
                    i.getConsumedAt(), i.getCreatedAt());
        }
    }
}
