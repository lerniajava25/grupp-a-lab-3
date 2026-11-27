package org.example.snorojning.area;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.example.snorojning.common.BadRequestException;
import org.junit.jupiter.api.Test;
import org.locationtech.jts.geom.Polygon;

class GeoJsonPolygonParserTests {

    private final GeoJsonPolygonParser parser = new GeoJsonPolygonParser();

    @Test
    void parsesPolygonAsWgs84() {
        Polygon polygon = parser.parse("""
                {"type":"Polygon","coordinates":[[[18.0,59.0],[18.1,59.0],[18.1,59.1],[18.0,59.0]]]}
                """);

        assertEquals(4326, polygon.getSRID());
        assertEquals(4, polygon.getNumPoints());
    }

    @Test
    void rejectsGeometryOutsideWgs84Bounds() {
        assertThrows(BadRequestException.class, () -> parser.parse("""
                {"type":"Polygon","coordinates":[[[181.0,59.0],[181.1,59.0],[181.1,59.1],[181.0,59.0]]]}
                """));
    }

    @Test
    void rejectsSelfIntersectingPolygon() {
        assertThrows(BadRequestException.class, () -> parser.parse("""
                {"type":"Polygon","coordinates":[[[18.0,59.0],[18.1,59.1],[18.0,59.1],[18.1,59.0],[18.0,59.0]]]}
                """));
    }

    @Test
    void rejectsNonPolygonGeometry() {
        assertThrows(BadRequestException.class, () -> parser.parse("""
                {"type":"Point","coordinates":[18.0,59.0]}
                """));
    }
}