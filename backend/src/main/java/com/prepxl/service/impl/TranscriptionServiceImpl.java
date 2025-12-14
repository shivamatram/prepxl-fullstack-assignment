package com.prepxl.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepxl.dto.response.TranscriptionResponse;
import com.prepxl.dto.response.WebSocketMessage;
import com.prepxl.service.GeminiService;
import com.prepxl.service.TranscriptionService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.util.Map;
import java.util.Queue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class TranscriptionServiceImpl implements TranscriptionService {

    private static final Logger log = LoggerFactory.getLogger(TranscriptionServiceImpl.class);

    private final GeminiService geminiService;
    private final ObjectMapper objectMapper;

    private final Map<String, TranscriptionState> activeTranscriptions = new ConcurrentHashMap<>();
    private final Map<String, Queue<byte[]>> audioBuffers = new ConcurrentHashMap<>();

    // Configuration
    private static final int BUFFER_THRESHOLD = 3; // Number of chunks to buffer before transcription
    private static final int MIN_AUDIO_SIZE = 1024; // Minimum bytes to send to API

    public TranscriptionServiceImpl(GeminiService geminiService, ObjectMapper objectMapper) {
        this.geminiService = geminiService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void startTranscription(WebSocketSession session) {
        String sessionId = session.getId();
        
        if (activeTranscriptions.containsKey(sessionId)) {
            log.warn("Transcription already active for session: {}", sessionId);
            return;
        }

        geminiService.startSession(sessionId);
        activeTranscriptions.put(sessionId, new TranscriptionState(sessionId));
        audioBuffers.put(sessionId, new ConcurrentLinkedQueue<>());

        log.info("Started transcription for session: {}", sessionId);
        
        // Send confirmation to client
        sendMessage(session, WebSocketMessage.connected("Transcription started"));
    }

    @Override
    @Async("audioProcessingExecutor")
    public void processAudioData(WebSocketSession session, byte[] audioData) {
        String sessionId = session.getId();
        TranscriptionState state = activeTranscriptions.get(sessionId);
        
        if (state == null) {
            log.warn("No active transcription for session: {}. Starting new session.", sessionId);
            startTranscription(session);
            state = activeTranscriptions.get(sessionId);
        }

        if (state == null || !session.isOpen()) {
            return;
        }

        // Add to buffer
        Queue<byte[]> buffer = audioBuffers.get(sessionId);
        if (buffer != null) {
            buffer.offer(audioData);
            state.incrementChunkCount();

            // Process when buffer threshold is reached or audio is large enough
            int bufferSize = getBufferSize(buffer);
            if (buffer.size() >= BUFFER_THRESHOLD || bufferSize >= MIN_AUDIO_SIZE * 2) {
                processBufferedAudio(session, state);
            }
        }
    }

    private void processBufferedAudio(WebSocketSession session, TranscriptionState state) {
        String sessionId = session.getId();
        Queue<byte[]> buffer = audioBuffers.get(sessionId);
        
        if (buffer == null || buffer.isEmpty() || state.isProcessing()) {
            return;
        }

        state.setProcessing(true);

        try {
            // Combine buffered chunks
            byte[] combinedAudio = combineAndClearBuffer(buffer);
            
            if (combinedAudio.length < MIN_AUDIO_SIZE) {
                log.debug("Session {}: Audio too small ({} bytes), waiting for more data", 
                        sessionId, combinedAudio.length);
                // Put back in buffer
                buffer.offer(combinedAudio);
                return;
            }

            log.debug("Session {}: Processing {} bytes of audio", sessionId, combinedAudio.length);

            // Send to Gemini for transcription
            geminiService.transcribeChunk(sessionId, combinedAudio, false)
                    .subscribe(
                            response -> {
                                if (response.hasText() && !response.hasError()) {
                                    state.appendText(response.getText());
                                    sendPartialResult(session, response);
                                } else if (response.hasError()) {
                                    log.warn("Session {}: Transcription returned error: {}", 
                                            sessionId, response.getErrorMessage());
                                }
                            },
                            error -> {
                                log.error("Session {}: Transcription failed: {}", 
                                        sessionId, error.getMessage());
                                sendError(session, "Transcription error: " + error.getMessage());
                            },
                            () -> log.debug("Session {}: Chunk transcription completed", sessionId)
                    );

        } finally {
            state.setProcessing(false);
        }
    }

    @Override
    public void endTranscription(WebSocketSession session) {
        String sessionId = session.getId();
        TranscriptionState state = activeTranscriptions.get(sessionId);
        
        if (state == null) {
            log.warn("No active transcription to end for session: {}", sessionId);
            return;
        }

        // Process any remaining buffered audio
        Queue<byte[]> buffer = audioBuffers.get(sessionId);
        if (buffer != null && !buffer.isEmpty()) {
            byte[] remaining = combineAndClearBuffer(buffer);
            if (remaining.length > 0) {
                geminiService.transcribeChunk(sessionId, remaining, true)
                        .subscribe(
                                response -> {
                                    if (response.hasText()) {
                                        state.appendText(response.getText());
                                    }
                                    sendFinalResultInternal(session, state);
                                },
                                error -> {
                                    log.error("Session {}: Final transcription failed: {}", 
                                            sessionId, error.getMessage());
                                    sendFinalResultInternal(session, state);
                                }
                        );
                return;
            }
        }

        sendFinalResultInternal(session, state);
    }

    private void sendFinalResultInternal(WebSocketSession session, TranscriptionState state) {
        String sessionId = session.getId();
        
        geminiService.endSession(sessionId)
                .subscribe(
                        response -> {
                            String finalText = state.getAccumulatedText();
                            if (finalText.isEmpty()) {
                                finalText = response.getText();
                            }
                            
                            TranscriptionResponse finalResponse = TranscriptionResponse.builder()
                                    .sessionId(sessionId)
                                    .text(finalText)
                                    .isFinal(true)
                                    .timestamp(System.currentTimeMillis())
                                    .confidence(0.95)
                                    .durationMs(state.getDurationMs())
                                    .build();
                            
                            sendFinalResult(session, finalResponse);
                            cleanup(sessionId);
                        },
                        error -> {
                            log.error("Session {}: Error ending session: {}", sessionId, error.getMessage());
                            cleanup(sessionId);
                        }
                );
    }

    @Override
    public void handleDisconnection(WebSocketSession session) {
        String sessionId = session.getId();
        log.info("Handling disconnection for session: {}", sessionId);
        
        TranscriptionState state = activeTranscriptions.get(sessionId);
        if (state != null) {
            geminiService.endSession(sessionId).subscribe();
        }
        
        cleanup(sessionId);
    }

    @Override
    public void sendPartialResult(WebSocketSession session, TranscriptionResponse response) {
        if (!session.isOpen()) {
            return;
        }

        WebSocketMessage message = WebSocketMessage.transcriptionPartial(
                session.getId(),
                response.getText()
        );
        
        sendMessage(session, message);
        log.debug("Session {}: Sent partial result: '{}'", 
                session.getId(), truncateText(response.getText()));
    }

    @Override
    public void sendFinalResult(WebSocketSession session, TranscriptionResponse response) {
        if (!session.isOpen()) {
            return;
        }

        WebSocketMessage message = WebSocketMessage.transcriptionFinal(
                session.getId(),
                response.getText(),
                response.getConfidence()
        );
        
        sendMessage(session, message);
        log.info("Session {}: Sent final result ({} chars)", 
                session.getId(), response.getText() != null ? response.getText().length() : 0);
    }

    @Override
    public void sendError(WebSocketSession session, String errorMessage) {
        if (!session.isOpen()) {
            return;
        }

        WebSocketMessage message = WebSocketMessage.error(session.getId(), errorMessage);
        sendMessage(session, message);
        log.warn("Session {}: Sent error: {}", session.getId(), errorMessage);
    }

    @Override
    public boolean isTranscriptionActive(String sessionId) {
        return activeTranscriptions.containsKey(sessionId);
    }

    @Override
    public String getCurrentTranscription(String sessionId) {
        TranscriptionState state = activeTranscriptions.get(sessionId);
        return state != null ? state.getAccumulatedText() : "";
    }

    private void sendMessage(WebSocketSession session, WebSocketMessage message) {
        try {
            if (session.isOpen()) {
                String json = objectMapper.writeValueAsString(message);
                synchronized (session) {
                    session.sendMessage(new TextMessage(json));
                }
            }
        } catch (IOException e) {
            log.error("Failed to send message to session {}: {}", session.getId(), e.getMessage());
        }
    }

    private void cleanup(String sessionId) {
        activeTranscriptions.remove(sessionId);
        audioBuffers.remove(sessionId);
        log.debug("Cleaned up transcription resources for session: {}", sessionId);
    }

    @Override
    public void cleanupSession(String sessionId) {
        cleanup(sessionId);
    }

    private byte[] combineAndClearBuffer(Queue<byte[]> buffer) {
        int totalSize = 0;
        for (byte[] chunk : buffer) {
            totalSize += chunk.length;
        }

        byte[] combined = new byte[totalSize];
        int offset = 0;
        
        byte[] chunk;
        while ((chunk = buffer.poll()) != null) {
            System.arraycopy(chunk, 0, combined, offset, chunk.length);
            offset += chunk.length;
        }

        return combined;
    }

    private int getBufferSize(Queue<byte[]> buffer) {
        int size = 0;
        for (byte[] chunk : buffer) {
            size += chunk.length;
        }
        return size;
    }

    private String truncateText(String text) {
        if (text == null) return "null";
        return text.length() > 50 ? text.substring(0, 50) + "..." : text;
    }

    /**
     * Internal class to track transcription state per session.
     */
    private static class TranscriptionState {
        private final String sessionId;
        private final long startTime;
        private final StringBuilder accumulatedText;
        private final AtomicBoolean processing;
        private int chunkCount;

        TranscriptionState(String sessionId) {
            this.sessionId = sessionId;
            this.startTime = System.currentTimeMillis();
            this.accumulatedText = new StringBuilder();
            this.processing = new AtomicBoolean(false);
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

        @SuppressWarnings("unused")
        int getChunkCount() {
            return chunkCount;
        }

        long getDurationMs() {
            return System.currentTimeMillis() - startTime;
        }

        boolean isProcessing() {
            return processing.get();
        }

        void setProcessing(boolean value) {
            processing.set(value);
        }
    }
}
