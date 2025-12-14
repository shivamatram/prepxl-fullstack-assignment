package com.prepxl.exception;

public class WebSocketException extends RuntimeException {

    private final String sessionId;

    public WebSocketException(String message) {
        super(message);
        this.sessionId = null;
    }

    public WebSocketException(String message, String sessionId) {
        super(message);
        this.sessionId = sessionId;
    }

    public WebSocketException(String message, Throwable cause) {
        super(message, cause);
        this.sessionId = null;
    }

    public WebSocketException(String message, String sessionId, Throwable cause) {
        super(message, cause);
        this.sessionId = sessionId;
    }

    public String getSessionId() {
        return sessionId;
    }
}

