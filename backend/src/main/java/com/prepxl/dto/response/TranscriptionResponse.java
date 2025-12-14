package com.prepxl.dto.response;

public class TranscriptionResponse {

    private String sessionId;
    private String text;
    private boolean isFinal;
    private long timestamp;
    private double confidence;
    private String language;
    private Long durationMs;
    private String errorMessage;

    public TranscriptionResponse() {
    }

    private TranscriptionResponse(Builder builder) {
        this.sessionId = builder.sessionId;
        this.text = builder.text;
        this.isFinal = builder.isFinal;
        this.timestamp = builder.timestamp;
        this.confidence = builder.confidence;
        this.language = builder.language;
        this.durationMs = builder.durationMs;
        this.errorMessage = builder.errorMessage;
    }

    public static Builder builder() {
        return new Builder();
    }

    // Getters
    public String getSessionId() {
        return sessionId;
    }

    public String getText() {
        return text;
    }

    public boolean isFinal() {
        return isFinal;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public double getConfidence() {
        return confidence;
    }

    public String getLanguage() {
        return language;
    }

    public Long getDurationMs() {
        return durationMs;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    // Setters
    public void setSessionId(String sessionId) {
        this.sessionId = sessionId;
    }

    public void setText(String text) {
        this.text = text;
    }

    public void setFinal(boolean isFinal) {
        this.isFinal = isFinal;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }

    public void setConfidence(double confidence) {
        this.confidence = confidence;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public void setDurationMs(Long durationMs) {
        this.durationMs = durationMs;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public boolean hasError() {
        return errorMessage != null && !errorMessage.isEmpty();
    }

    public boolean hasText() {
        return text != null && !text.isEmpty();
    }

    @Override
    public String toString() {
        return "TranscriptionResponse{" +
                "sessionId='" + sessionId + '\'' +
                ", text='" + (text != null ? (text.length() > 50 ? text.substring(0, 50) + "..." : text) : "null") + '\'' +
                ", isFinal=" + isFinal +
                ", timestamp=" + timestamp +
                ", confidence=" + confidence +
                '}';
    }

    public static class Builder {
        private String sessionId;
        private String text;
        private boolean isFinal;
        private long timestamp;
        private double confidence;
        private String language;
        private Long durationMs;
        private String errorMessage;

        public Builder sessionId(String sessionId) {
            this.sessionId = sessionId;
            return this;
        }

        public Builder text(String text) {
            this.text = text;
            return this;
        }

        public Builder isFinal(boolean isFinal) {
            this.isFinal = isFinal;
            return this;
        }

        public Builder timestamp(long timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public Builder confidence(double confidence) {
            this.confidence = confidence;
            return this;
        }

        public Builder language(String language) {
            this.language = language;
            return this;
        }

        public Builder durationMs(Long durationMs) {
            this.durationMs = durationMs;
            return this;
        }

        public Builder errorMessage(String errorMessage) {
            this.errorMessage = errorMessage;
            return this;
        }

        public TranscriptionResponse build() {
            return new TranscriptionResponse(this);
        }
    }

    // Factory methods for common responses
    public static TranscriptionResponse partial(String sessionId, String text) {
        return builder()
                .sessionId(sessionId)
                .text(text)
                .isFinal(false)
                .timestamp(System.currentTimeMillis())
                .confidence(0.9)
                .build();
    }

    public static TranscriptionResponse finalResult(String sessionId, String text) {
        return builder()
                .sessionId(sessionId)
                .text(text)
                .isFinal(true)
                .timestamp(System.currentTimeMillis())
                .confidence(0.95)
                .build();
    }

    public static TranscriptionResponse error(String sessionId, String errorMessage) {
        return builder()
                .sessionId(sessionId)
                .errorMessage(errorMessage)
                .isFinal(true)
                .timestamp(System.currentTimeMillis())
                .build();
    }
}
