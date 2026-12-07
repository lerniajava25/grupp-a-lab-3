package org.example.snorojning.photo;

import java.time.Instant;
import java.util.UUID;

import org.example.snorojning.area.Area;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "area_photos")
public class AreaPhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "area_id", nullable = false)
    private Area area;

    @Column(nullable = false, unique = true, length = 500)
    private String objectKey;

    @Column(nullable = false, length = 255)
    private String originalFilename;

    @Column(nullable = false, length = 100)
    private String contentType;

    @Column(nullable = false)
    private long size;

    @Column
    private Boolean containsSnow;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    private SnowAnalysisStatus snowAnalysisStatus = SnowAnalysisStatus.NOT_CONFIGURED;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected AreaPhoto() {
    }

    public AreaPhoto(Area area, String objectKey, String originalFilename, String contentType, long size) {
        this.area = area;
        this.objectKey = objectKey;
        this.originalFilename = originalFilename;
        this.contentType = contentType;
        this.size = size;
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public Area getArea() {
        return area;
    }

    public String getObjectKey() {
        return objectKey;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public String getContentType() {
        return contentType;
    }

    public long getSize() {
        return size;
    }

    public Boolean getContainsSnow() {
        return containsSnow;
    }

    public SnowAnalysisStatus getSnowAnalysisStatus() {
        return snowAnalysisStatus == null ? SnowAnalysisStatus.NOT_CONFIGURED : snowAnalysisStatus;
    }

    public void setSnowAnalysis(SnowAnalysisResult result) {
        this.containsSnow = result.containsSnow();
        this.snowAnalysisStatus = result.status();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}