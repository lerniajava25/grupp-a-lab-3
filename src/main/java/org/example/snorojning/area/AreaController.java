package org.example.snorojning.area;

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
@RequestMapping("/api/areas")
public class AreaController {

    private final AreaService areaService;

    public AreaController(AreaService areaService) {
        this.areaService = areaService;
    }

    @PostMapping
    public ResponseEntity<AreaResponse> create(@Valid @RequestBody CreateAreaRequest request) {
        AreaResponse area = areaService.create(request);
        return ResponseEntity.created(URI.create("/api/areas/" + area.id())).body(area);
    }

    @GetMapping
    public List<AreaResponse> list() {
        return areaService.list();
    }

    @GetMapping("/{areaId}")
    public AreaResponse get(@PathVariable UUID areaId) {
        return areaService.get(areaId);
    }
}