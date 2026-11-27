package org.example.snorojning.area;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AreaRepository extends JpaRepository<Area, UUID> {
}