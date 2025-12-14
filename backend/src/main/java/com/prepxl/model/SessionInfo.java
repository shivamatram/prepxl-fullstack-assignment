package com.prepxl.model;

import java.time.Instant;
import java.util.concurrent.atomic.AtomicLong;

public class SessionInfo {

    private final String sessionId;
    private final Instant connectedAt;
    private final AtomicLong bytesReceived;
    private final AtomicLong chunksReceived;
    private volatile Instant lastActivityAt;
    private volatile boolean streaming;

    private SessionInfo(Builder builder) {
        this.sessionId = builder.sessionId;
        this.connectedAt = builder.connectedAt;
        this.bytesReceived = builder.bytesReceived;
        this.chunksReceived = builder.chunksReceived;
        this.lastActivityAt = builder.lastActivityAt;
        this.streaming = builder.streaming;
    }

    public static SessionInfo create(String sessionId) {
        return builder()
                .sessionId(sessionId)
                .connectedAt(Instant.now())
                .bytesReceived(new AtomicLong(0))
                .chunksReceived(new AtomicLong(0))
                .lastActivityAt(Instant.now())
                .streaming(false)
                .build();
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getSessionId() { return sessionId; }
    public Instant getConnectedAt() { return connectedAt; }
    public AtomicLong getBytesReceived() { return bytesReceived; }
    public AtomicLong getChunksReceived() { return chunksReceived; }
    public Instant getLastActivityAt() { return lastActivityAt; }
    public boolean isStreaming() { return streaming; }
    public void setStreaming(boolean streaming) { this.streaming = streaming; }

    public void updateActivity() {
        this.lastActivityAt = Instant.now();
    }

    public void addBytes(long bytes) {
        this.bytesReceived.addAndGet(bytes);
        this.chunksReceived.incrementAndGet();
        updateActivity();
    }

    public long getTotalBytesReceived() {
        return bytesReceived.get();
    }

    public long getTotalChunksReceived() {
        return chunksReceived.get();
    }

    public static class Builder {
        private String sessionId;
        private Instant connectedAt;
        private AtomicLong bytesReceived;
        private AtomicLong chunksReceived;
        private Instant lastActivityAt;
        private boolean streaming;

        public Builder sessionId(String sessionId) { this.sessionId = sessionId; return this; }
        public Builder connectedAt(Instant connectedAt) { this.connectedAt = connectedAt; return this; }
        public Builder bytesReceived(AtomicLong bytesReceived) { this.bytesReceived = bytesReceived; return this; }
        public Builder chunksReceived(AtomicLong chunksReceived) { this.chunksReceived = chunksReceived; return this; }
        public Builder lastActivityAt(Instant lastActivityAt) { this.lastActivityAt = lastActivityAt; return this; }
        public Builder streaming(boolean streaming) { this.streaming = streaming; return this; }
        public SessionInfo build() { return new SessionInfo(this); }
    }
}

