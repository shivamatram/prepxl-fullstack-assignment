package com.prepxl.exception;

public class AudioProcessingException extends RuntimeException {

    private final String sessionId;

    public AudioProcessingException(String message) {
        super(message);
        this.sessionId = null;
    }

    public AudioProcessingException(String message, String sessionId) {
        super(message);
        this.sessionId = sessionId;
    }

    public AudioProcessingException(String message, Throwable cause) {
        super(message, cause);
        this.sessionId = null;
    }

    public AudioProcessingException(String message, String sessionId, Throwable cause) {
        super(message, cause);
        this.sessionId = sessionId;
    }

    public String getSessionId() {
        return sessionId;
    }
}

