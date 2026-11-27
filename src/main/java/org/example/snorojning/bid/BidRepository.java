package org.example.snorojning.bid;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BidRepository extends JpaRepository<Bid, UUID> {

    List<Bid> findByAreaIdOrderByCreatedAtDesc(UUID areaId);
}