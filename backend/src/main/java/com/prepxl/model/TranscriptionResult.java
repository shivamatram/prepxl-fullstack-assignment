package com.prepxl.model;

public class TranscriptionResult {
    private final String text;
    private final boolean isFinal;
    private final Double confidence;
    private final long timestamp;

    public TranscriptionResult(String text, boolean isFinal, Double confidence) {
        this.text = text;
        this.isFinal = isFinal;
        this.confidence = confidence;
        this.timestamp = System.currentTimeMillis();
    }

    public String getText() { return text; }
    public boolean isFinal() { return isFinal; }
    public Double getConfidence() { return confidence; }
    public long getTimestamp() { return timestamp; }
}
