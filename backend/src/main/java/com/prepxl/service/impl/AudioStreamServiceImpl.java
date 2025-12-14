package com.prepxl.service.impl;

import com.prepxl.exception.AudioProcessingException;
import com.prepxl.model.AudioData;
import com.prepxl.service.AudioStreamService;
import com.prepxl.websocket.WebSocketSessionManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Queue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class AudioStreamServiceImpl implements AudioStreamService {

    private static final Logger log = LoggerFactory.getLogger(AudioStreamServiceImpl.class);

    private final WebSocketSessionManager sessionManager;
    private final Map<String, Queue<AudioData>> audioBuffers = new ConcurrentHashMap<>();
    private final Map<String, AtomicLong> sequenceCounters = new ConcurrentHashMap<>();
    private final Map<String, Boolean> streamingStates = new ConcurrentHashMap<>();

    @Value("${audio.min-chunk-size:100}")
    private int minChunkSize;

    @Value("${audio.max-chunk-size:1048576}")
    private int maxChunkSize;

    public AudioStreamServiceImpl(WebSocketSessionManager sessionManager) {
        this.sessionManager = sessionManager;
    }

    @Override
    public void startStream(String sessionId) {
        audioBuffers.put(sessionId, new ConcurrentLinkedQueue<>());
        sequenceCounters.put(sessionId, new AtomicLong(0));
        streamingStates.put(sessionId, true);
        sessionManager.setStreamingState(sessionId, true);
        log.info("Audio stream started for session: {}", sessionId);
    }

    @Override
    public void endStream(String sessionId) {
        streamingStates.put(sessionId, false);
        sessionManager.setStreamingState(sessionId, false);
        
        Queue<AudioData> buffer = audioBuffers.get(sessionId);
        if (buffer != null) {
            int remainingChunks = buffer.size();
            if (remainingChunks > 0) {
                log.debug("Session {} ended with {} buffered chunks", sessionId, remainingChunks);
            }
        }
        
        log.info("Audio stream ended for session: {}", sessionId);
    }

    @Override
    @Async("audioProcessingExecutor")
    public CompletableFuture<Void> processAudioChunk(String sessionId, byte[] audioData) {
        return CompletableFuture.runAsync(() -> {
            try {
                validateAudioData(sessionId, audioData);
                
                if (!isStreaming(sessionId)) {
                    log.warn("Received audio chunk for non-streaming session: {}", sessionId);
                    return;
                }

                AtomicLong counter = sequenceCounters.get(sessionId);
                long sequenceNumber = counter != null ? counter.incrementAndGet() : 0;

                AudioData data = AudioData.create(sessionId, audioData, sequenceNumber);
                
                Queue<AudioData> buffer = audioBuffers.get(sessionId);
                if (buffer != null) {
                    buffer.offer(data);
                }

                sessionManager.updateSessionActivity(sessionId, audioData.length);
                
                log.debug("Processed audio chunk {} for session {} ({} bytes)",
                        sequenceNumber, sessionId, audioData.length);

            } catch (AudioProcessingException e) {
                log.error("Error processing audio chunk for session {}: {}", sessionId, e.getMessage());
                throw e;
            } catch (Exception e) {
                log.error("Unexpected error processing audio for session {}: ", sessionId, e);
                throw new AudioProcessingException("Failed to process audio chunk", sessionId, e);
            }
        });
    }

    @Override
    public boolean isStreaming(String sessionId) {
        return Boolean.TRUE.equals(streamingStates.get(sessionId));
    }

    @Override
    public void cleanupSession(String sessionId) {
        audioBuffers.remove(sessionId);
        sequenceCounters.remove(sessionId);
        streamingStates.remove(sessionId);
        log.debug("Cleaned up audio stream resources for session: {}", sessionId);
    }

    private void validateAudioData(String sessionId, byte[] audioData) {
        if (audioData == null) {
            throw new AudioProcessingException("Audio data cannot be null", sessionId);
        }

        if (audioData.length < minChunkSize) {
            throw new AudioProcessingException(
                    String.format("Audio chunk too small: %d bytes (minimum: %d)", 
                            audioData.length, minChunkSize),
                    sessionId
            );
        }

        if (audioData.length > maxChunkSize) {
            throw new AudioProcessingException(
                    String.format("Audio chunk too large: %d bytes (maximum: %d)", 
                            audioData.length, maxChunkSize),
                    sessionId
            );
        }
    }

    public Queue<AudioData> getAudioBuffer(String sessionId) {
        return audioBuffers.get(sessionId);
    }
}
