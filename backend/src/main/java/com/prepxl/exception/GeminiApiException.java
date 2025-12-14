package com.prepxl.exception;

public class GeminiApiException extends RuntimeException {

    private final String sessionId;

    public GeminiApiException(String message) {
        super(message);
        this.sessionId = null;
    }

    public GeminiApiException(String message, String sessionId) {
        super(message);
        this.sessionId = sessionId;
    }

    public GeminiApiException(String message, Throwable cause) {
        super(message, cause);
        this.sessionId = null;
    }

    public GeminiApiException(String message, String sessionId, Throwable cause) {
        super(message, cause);
        this.sessionId = sessionId;
    }

    public String getSessionId() {
        return sessionId;
    }
}

