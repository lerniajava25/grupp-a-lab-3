package org.example.snorojning.bid;

import java.util.List;
import java.util.UUID;

import org.example.snorojning.area.Area;
import org.example.snorojning.area.AreaService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class BidService {

    private final AreaService areaService;
    private final BidRepository bidRepository;

    public BidService(AreaService areaService, BidRepository bidRepository) {
        this.areaService = areaService;
        this.bidRepository = bidRepository;
    }

    public BidResponse create(UUID areaId, CreateBidRequest request) {
        Area area = areaService.findArea(areaId);
        Bid bid = new Bid(area, request.contractorName().trim(), request.contractorEmail().trim(),
                request.amount(), normalizeMessage(request.message()));
        return response(bidRepository.save(bid));
    }

    @Transactional(readOnly = true)
    public List<BidResponse> list(UUID areaId) {
        areaService.findArea(areaId);
        return bidRepository.findByAreaIdOrderByCreatedAtDesc(areaId).stream()
                .map(this::response)
                .toList();
    }

    private BidResponse response(Bid bid) {
        return new BidResponse(bid.getId(), bid.getArea().getId(), bid.getContractorName(),
                bid.getContractorEmail(), bid.getAmount(), bid.getMessage(), bid.getCreatedAt());
    }

    private String normalizeMessage(String message) {
        return message == null || message.isBlank() ? null : message.trim();
    }
}