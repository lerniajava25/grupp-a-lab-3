package org.example.snorojning.photo;

import java.time.Instant;
import java.util.UUID;

public record PhotoResponse(
        UUID id,
        String originalFilename,
        String contentType,
        long size,
        Instant createdAt,
        String downloadUrl,
        Boolean containsSnow,
        SnowAnalysisStatus snowAnalysisStatus) {
}