package org.example.snorojning.bid;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import org.example.snorojning.area.Area;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "snow_bids")
public class Bid {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "area_id", nullable = false)
    private Area area;

    @Column(nullable = false, length = 120)
    private String contractorName;

    @Column(nullable = false, length = 254)
    private String contractorEmail;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(length = 2000)
    private String message;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Bid() {
    }

    public Bid(Area area, String contractorName, String contractorEmail, BigDecimal amount, String message) {
        this.area = area;
        this.contractorName = contractorName;
        this.contractorEmail = contractorEmail;
        this.amount = amount;
        this.message = message;
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public Area getArea() {
        return area;
    }

    public String getContractorName() {
        return contractorName;
    }

    public String getContractorEmail() {
        return contractorEmail;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getMessage() {
        return message;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}