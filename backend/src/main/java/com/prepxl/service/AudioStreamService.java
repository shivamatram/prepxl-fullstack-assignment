package com.prepxl.service;

import com.prepxl.model.AudioData;
import org.springframework.web.socket.WebSocketSession;

import java.util.concurrent.CompletableFuture;

public interface AudioStreamService {

    void startStream(String sessionId);

    void endStream(String sessionId);

    CompletableFuture<Void> processAudioChunk(String sessionId, byte[] audioData);

    boolean isStreaming(String sessionId);

    void cleanupSession(String sessionId);
}

