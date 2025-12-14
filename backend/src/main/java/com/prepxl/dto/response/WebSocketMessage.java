package com.prepxl.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class WebSocketMessage {

    private String type;
    private String text;
    private Long timestamp;
    private String sessionId;
    private Double confidence;
    private Boolean isFinal;
    private String error;

    private WebSocketMessage(Builder builder) {
        this.type = builder.type;
        this.text = builder.text;
        this.timestamp = builder.timestamp;
        this.sessionId = builder.sessionId;
        this.confidence = builder.confidence;
        this.isFinal = builder.isFinal;
        this.error = builder.error;
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getType() { return type; }
    public String getText() { return text; }
    public Long getTimestamp() { return timestamp; }
    public String getSessionId() { return sessionId; }
    public Double getConfidence() { return confidence; }
    public Boolean getIsFinal() { return isFinal; }
    public String getError() { return error; }

    public static WebSocketMessage transcriptionPartial(String sessionId, String text) {
        return builder()
                .type("transcription_partial")
                .sessionId(sessionId)
                .text(text)
                .timestamp(System.currentTimeMillis())
                .isFinal(false)
                .build();
    }

    public static WebSocketMessage transcriptionFinal(String sessionId, String text, Double confidence) {
        return builder()
                .type("transcription_final")
                .sessionId(sessionId)
                .text(text)
                .timestamp(System.currentTimeMillis())
                .confidence(confidence)
                .isFinal(true)
                .build();
    }

    public static WebSocketMessage error(String sessionId, String errorMessage) {
        return builder()
                .type("transcription_error")
                .sessionId(sessionId)
                .text(errorMessage)
                .error(errorMessage)
                .timestamp(System.currentTimeMillis())
                .isFinal(false)
                .build();
    }

    public static WebSocketMessage pong() {
        return builder()
                .type("pong")
                .timestamp(System.currentTimeMillis())
                .build();
    }

    public static WebSocketMessage connected(String sessionId) {
        return builder()
                .type("connected")
                .sessionId(sessionId)
                .timestamp(System.currentTimeMillis())
                .build();
    }

    public static class Builder {
        private String type;
        private String text;
        private Long timestamp;
        private String sessionId;
        private Double confidence;
        private Boolean isFinal;
        private String error;

        public Builder type(String type) { this.type = type; return this; }
        public Builder text(String text) { this.text = text; return this; }
        public Builder timestamp(Long timestamp) { this.timestamp = timestamp; return this; }
        public Builder sessionId(String sessionId) { this.sessionId = sessionId; return this; }
        public Builder confidence(Double confidence) { this.confidence = confidence; return this; }
        public Builder isFinal(Boolean isFinal) { this.isFinal = isFinal; return this; }
        public Builder error(String error) { this.error = error; return this; }
        public WebSocketMessage build() { return new WebSocketMessage(this); }
    }
}

