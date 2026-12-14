package dev.indiedev.delivery.consumer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public record LocationEvent(
        @NotBlank String orderId,
        @NotBlank String riderId,
        @NotBlank String eventType, // ORDER_PICKED_UP | LOCATION_UPDATED | ORDER_DELIVERED
        @NotNull Double lat,
        @NotNull Double lng,
        @NotNull Instant timestamp
) {
}
