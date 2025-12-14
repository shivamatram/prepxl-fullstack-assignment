package com.prepxl.model;

import java.time.Instant;

public class AudioData {

    private final String sessionId;
    private final byte[] data;
    private final int chunkIndex;
    private final Instant timestamp;
    private final long sequenceNumber;

    private AudioData(Builder builder) {
        this.sessionId = builder.sessionId;
        this.data = builder.data;
        this.chunkIndex = builder.chunkIndex;
        this.timestamp = builder.timestamp;
        this.sequenceNumber = builder.sequenceNumber;
    }

    public static AudioData create(String sessionId, byte[] data, long sequenceNumber) {
        return builder()
                .sessionId(sessionId)
                .data(data)
                .chunkIndex((int) sequenceNumber)
                .timestamp(Instant.now())
                .sequenceNumber(sequenceNumber)
                .build();
    }

    public static Builder builder() {
        return new Builder();
    }

    public String getSessionId() { return sessionId; }
    public byte[] getData() { return data; }
    public int getChunkIndex() { return chunkIndex; }
    public Instant getTimestamp() { return timestamp; }
    public long getSequenceNumber() { return sequenceNumber; }

    public int getDataSize() {
        return data != null ? data.length : 0;
    }

    public boolean isEmpty() {
        return data == null || data.length == 0;
    }

    public static class Builder {
        private String sessionId;
        private byte[] data;
        private int chunkIndex;
        private Instant timestamp;
        private long sequenceNumber;

        public Builder sessionId(String sessionId) { this.sessionId = sessionId; return this; }
        public Builder data(byte[] data) { this.data = data; return this; }
        public Builder chunkIndex(int chunkIndex) { this.chunkIndex = chunkIndex; return this; }
        public Builder timestamp(Instant timestamp) { this.timestamp = timestamp; return this; }
        public Builder sequenceNumber(long sequenceNumber) { this.sequenceNumber = sequenceNumber; return this; }
        public AudioData build() { return new AudioData(this); }
    }
}

