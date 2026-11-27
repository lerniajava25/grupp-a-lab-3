package org.example.snorojning.area;

import org.example.snorojning.common.BadRequestException;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.PrecisionModel;
import org.locationtech.jts.io.ParseException;
import org.locationtech.jts.io.geojson.GeoJsonReader;
import org.springframework.stereotype.Component;

import tools.jackson.databind.JsonNode;

@Component
public class GeoJsonPolygonParser {

    private static final int MAX_COORDINATES = 10_000;
    private static final int MAX_GEOJSON_LENGTH = 1_000_000;
    private static final GeometryFactory GEOMETRY_FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    public Polygon parse(JsonNode geoJson) {
        if (geoJson == null) {
            throw new BadRequestException("Geometrin måste anges.");
        }
        return parse(geoJson.toString());
    }

    public Polygon parse(String geoJson) {
        if (geoJson == null || geoJson.length() > MAX_GEOJSON_LENGTH) {
            throw new BadRequestException("GeoJSON får vara högst 1 MB.");
        }
        try {
            Geometry geometry = new GeoJsonReader(GEOMETRY_FACTORY).read(geoJson);
            if (!(geometry instanceof Polygon polygon)) {
                throw new BadRequestException("Geometrin måste vara en GeoJSON Polygon.");
            }
            if (polygon.isEmpty() || polygon.getNumPoints() < 4 || polygon.getNumPoints() > MAX_COORDINATES) {
                throw new BadRequestException("Polygonen måste ha mellan 4 och 10 000 koordinater.");
            }
            if (!polygon.isValid() || polygon.getArea() == 0) {
                throw new BadRequestException("Polygonen är ogiltig eller har ingen area.");
            }
            for (Coordinate coordinate : polygon.getCoordinates()) {
                if (!Double.isFinite(coordinate.getX()) || !Double.isFinite(coordinate.getY())
                        || coordinate.getX() < -180 || coordinate.getX() > 180
                        || coordinate.getY() < -90 || coordinate.getY() > 90) {
                    throw new BadRequestException("Koordinater måste vara longitud/latitud inom WGS84.");
                }
            }
            return polygon;
        } catch (ParseException exception) {
            throw new BadRequestException("Geometrin måste vara giltig GeoJSON.");
        }
    }
}