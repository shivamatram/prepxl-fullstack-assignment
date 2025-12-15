package com.prepxl.service.impl;

import com.prepxl.client.GeminiApiClient;
import com.prepxl.config.GeminiConfig;
import com.prepxl.dto.response.TranscriptionResponse;
import com.prepxl.service.GeminiService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GeminiServiceImpl implements GeminiService {

    private static final Logger log = LoggerFactory.getLogger(GeminiServiceImpl.class);

    private final GeminiApiClient geminiApiClient;
    private final GeminiConfig geminiConfig;
    private final Map<String, TranscriptionSession> activeSessions = new ConcurrentHashMap<>();

    public GeminiServiceImpl(GeminiApiClient geminiApiClient, GeminiConfig geminiConfig) {
        this.geminiApiClient = geminiApiClient;
        this.geminiConfig = geminiConfig;
    }

    @Override
    public Mono<TranscriptionResponse> transcribeChunk(String sessionId, byte[] audioData, boolean isFinal) {
        if (!isConfigured() && !geminiConfig.isDemoMode()) {
            log.warn("Gemini API not configured - returning empty response");
            return Mono.just(TranscriptionResponse.error(sessionId, "Gemini API not configured"));
        }

        TranscriptionSession session = activeSessions.get(sessionId);
        if (session == null) {
            log.warn("No active session found for: {}. Creating new session.", sessionId);
            startSession(sessionId);
            session = activeSessions.get(sessionId);
        }

        TranscriptionSession finalSession = session;
        
        return geminiApiClient.transcribeAudio(sessionId, audioData, isFinal)
                .doOnNext(response -> {
                    if (response.hasText()) {
                        finalSession.appendText(response.getText());
                        finalSession.incrementChunkCount();
                        log.debug("Session {}: Transcribed chunk {} - '{}'", 
                                sessionId, finalSession.getChunkCount(), truncateText(response.getText()));
                    }
                })
                .doOnError(error -> 
                    log.error("Session {}: Transcription error - {}", sessionId, error.getMessage()))
                .onErrorResume(error -> 
                    Mono.just(TranscriptionResponse.error(sessionId, error.getMessage())));
    }

    @Override
    public Flux<TranscriptionResponse> streamTranscription(String sessionId, Flux<byte[]> audioChunks) {
        if (!isConfigured() && !geminiConfig.isDemoMode()) {
            return Flux.error(new IllegalStateException("Gemini API not configured"));
        }

        startSession(sessionId);
        TranscriptionSession session = activeSessions.get(sessionId);

        return audioChunks
                .flatMap(chunk -> {
                    session.incrementChunkCount();
                    return transcribeChunk(sessionId, chunk, false);
                })
                .doOnComplete(() -> {
                    log.info("Session {}: Stream completed with {} chunks", 
                            sessionId, session.getChunkCount());
                })
                .doOnError(error -> 
                    log.error("Session {}: Stream error - {}", sessionId, error.getMessage()));
    }

    @Override
    public void startSession(String sessionId) {
        if (activeSessions.containsKey(sessionId)) {
            log.debug("Session {} already exists", sessionId);
            return;
        }

        TranscriptionSession session = new TranscriptionSession(sessionId);
        activeSessions.put(sessionId, session);
        log.info("Started transcription session: {}", sessionId);
    }

    @Override
    public Mono<TranscriptionResponse> endSession(String sessionId) {
        TranscriptionSession session = activeSessions.remove(sessionId);
        
        if (session == null) {
            log.warn("No session found to end: {}", sessionId);
            return Mono.just(TranscriptionResponse.builder()
                    .sessionId(sessionId)
                    .text("")
                    .isFinal(true)
                    .timestamp(Instant.now().toEpochMilli())
                    .build());
        }

        String finalText = session.getAccumulatedText();
        log.info("Ended transcription session {}: {} chunks, {} chars", 
                sessionId, session.getChunkCount(), finalText.length());

        geminiApiClient.cancelSession(sessionId);

        return Mono.just(TranscriptionResponse.builder()
                .sessionId(sessionId)
                .text(finalText)
                .isFinal(true)
                .timestamp(Instant.now().toEpochMilli())
                .confidence(0.95)
                .durationMs(session.getDurationMs())
                .build());
    }

    @Override
    public boolean isSessionActive(String sessionId) {
        return activeSessions.containsKey(sessionId);
    }

    @Override
    public String getAccumulatedText(String sessionId) {
        TranscriptionSession session = activeSessions.get(sessionId);
        return session != null ? session.getAccumulatedText() : "";
    }

    @Override
    public boolean isConfigured() {
        return geminiConfig.isConfigured();
    }

    private String truncateText(String text) {
        if (text == null) return "null";
        return text.length() > 50 ? text.substring(0, 50) + "..." : text;
    }

    /**
     * Internal class to track transcription session state.
     */
    private static class TranscriptionSession {
        private final String sessionId;
        private final Instant startTime;
        private final StringBuilder accumulatedText;
        private final Sinks.Many<byte[]> audioSink;
        private int chunkCount;

        TranscriptionSession(String sessionId) {
            this.sessionId = sessionId;
            this.startTime = Instant.now();
            this.accumulatedText = new StringBuilder();
            this.audioSink = Sinks.many().multicast().onBackpressureBuffer();
            this.chunkCount = 0;
        }

        synchronized void appendText(String text) {
            if (text != null && !text.isEmpty()) {
                if (accumulatedText.length() > 0) {
                    accumulatedText.append(" ");
                }
                accumulatedText.append(text.trim());
            }
        }

        synchronized String getAccumulatedText() {
            return accumulatedText.toString();
        }

        void incrementChunkCount() {
            this.chunkCount++;
        }

        int getChunkCount() {
            return chunkCount;
        }

        long getDurationMs() {
            return Instant.now().toEpochMilli() - startTime.toEpochMilli();
        }

        @SuppressWarnings("unused")
        Flux<byte[]> getAudioFlux() {
            return audioSink.asFlux();
        }

        @SuppressWarnings("unused")
        void emitAudio(byte[] audio) {
            audioSink.tryEmitNext(audio);
        }

        @SuppressWarnings("unused")
        void complete() {
            audioSink.tryEmitComplete();
        }
    }
}
