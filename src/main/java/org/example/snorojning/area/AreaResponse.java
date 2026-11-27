package org.example.snorojning.area;

import java.time.Instant;
import java.util.UUID;

import tools.jackson.databind.JsonNode;

public record AreaResponse(UUID id, String name, String description, JsonNode geometry, Instant createdAt) {
}