package org.example.snorojning.area;

import java.time.Instant;
import java.util.UUID;

import org.locationtech.jts.geom.Polygon;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "snow_areas")
public class Area {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false, columnDefinition = "geometry(Polygon,4326)")
    private Polygon boundary;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Area() {
    }

    public Area(String name, String description, Polygon boundary) {
        this.name = name;
        this.description = description;
        this.boundary = boundary;
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public Polygon getBoundary() {
        return boundary;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}