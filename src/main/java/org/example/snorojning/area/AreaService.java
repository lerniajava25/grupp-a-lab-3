package org.example.snorojning.area;

import java.util.List;
import java.util.UUID;

import org.example.snorojning.common.NotFoundException;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.io.geojson.GeoJsonWriter;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional
public class AreaService {

    private final AreaRepository areaRepository;
    private final GeoJsonPolygonParser polygonParser;
    private final JsonMapper jsonMapper;

    public AreaService(AreaRepository areaRepository, GeoJsonPolygonParser polygonParser, JsonMapper jsonMapper) {
        this.areaRepository = areaRepository;
        this.polygonParser = polygonParser;
        this.jsonMapper = jsonMapper;
    }

    public AreaResponse create(CreateAreaRequest request) {
        Polygon boundary = polygonParser.parse(request.geometry());
        Area area = new Area(request.name().trim(), normalizeDescription(request.description()), boundary);
        return response(areaRepository.save(area));
    }

    @Transactional(readOnly = true)
    public List<AreaResponse> list() {
        return areaRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(this::response)
                .toList();
    }

    @Transactional(readOnly = true)
    public AreaResponse get(UUID id) {
        return response(findArea(id));
    }

    public Area findArea(UUID id) {
        return areaRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Området hittades inte."));
    }

    private AreaResponse response(Area area) {
        return new AreaResponse(area.getId(), area.getName(), area.getDescription(),
                geometryJson(area.getBoundary()), area.getCreatedAt());
    }

    private JsonNode geometryJson(Polygon polygon) {
        try {
            return jsonMapper.readTree(new GeoJsonWriter().write(polygon));
        } catch (JacksonException exception) {
            throw new IllegalStateException("Kunde inte serialisera områdets geometri.", exception);
        }
    }

    private String normalizeDescription(String description) {
        return description == null || description.isBlank() ? null : description.trim();
    }
}