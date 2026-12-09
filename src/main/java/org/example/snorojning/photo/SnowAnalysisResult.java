package org.example.snorojning.photo;

public record SnowAnalysisResult(Boolean containsSnow, SnowAnalysisStatus status) {

    static SnowAnalysisResult notConfigured() {
        return new SnowAnalysisResult(null, SnowAnalysisStatus.NOT_CONFIGURED);
    }

    static SnowAnalysisResult failed() {
        return new SnowAnalysisResult(null, SnowAnalysisStatus.FAILED);
    }

    static SnowAnalysisResult completed(boolean containsSnow) {
        return new SnowAnalysisResult(containsSnow, SnowAnalysisStatus.COMPLETED);
    }
}