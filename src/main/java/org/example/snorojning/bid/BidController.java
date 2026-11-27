package org.example.snorojning.bid;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/areas/{areaId}/bids")
public class BidController {

    private final BidService bidService;

    public BidController(BidService bidService) {
        this.bidService = bidService;
    }

    @PostMapping
    public ResponseEntity<BidResponse> create(
            @PathVariable UUID areaId,
            @Valid @RequestBody CreateBidRequest request) {
        BidResponse bid = bidService.create(areaId, request);
        return ResponseEntity.created(URI.create("/api/areas/" + areaId + "/bids/" + bid.id())).body(bid);
    }

    @GetMapping
    public List<BidResponse> list(@PathVariable UUID areaId) {
        return bidService.list(areaId);
    }
}