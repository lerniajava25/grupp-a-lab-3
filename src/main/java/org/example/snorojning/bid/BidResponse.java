package org.example.snorojning.bid;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record BidResponse(
        UUID id,
        UUID areaId,
        String contractorName,
        String contractorEmail,
        BigDecimal amount,
        String message,
        Instant createdAt) {
}