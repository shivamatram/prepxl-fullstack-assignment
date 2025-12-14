package com.prepxl.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepxl.dto.response.WebSocketMessage;
import com.prepxl.service.TranscriptionService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.AbstractWebSocketHandler;

import java.io.IOException;
import java.nio.ByteBuffer;

/**
 * WebSocket handler specifically for real-time transcription.
 * Receives audio data and returns transcription results.
 */
@Component
public class TranscriptionWebSocketHandler extends AbstractWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(TranscriptionWebSocketHandler.class);

    private final TranscriptionService transcriptionService;
    private final WebSocketSessionManager sessionManager;
    private final ObjectMapper objectMapper;

    public TranscriptionWebSocketHandler(
            TranscriptionService transcriptionService,
            WebSocketSessionManager sessionManager,
            ObjectMapper objectMapper) {
        this.transcriptionService = transcriptionService;
        this.sessionManager = sessionManager;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String sessionId = session.getId();
        log.info("Transcription WebSocket connection established: {}", sessionId);

        sessionManager.registerSession(session);
        
        // Send connection confirmation
        sendMessage(session, WebSocketMessage.connected("Connected to transcription service"));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String sessionId = session.getId();
        String payload = message.getPayload();
        
        log.debug("Session {}: Received text message: {}", sessionId, truncatePayload(payload));

        try {
            JsonNode json = objectMapper.readTree(payload);
            String type = json.has("type") ? json.get("type").asText() : "";

            switch (type.toUpperCase()) {
                case "START":
                case "START_STREAM":
                    handleStartStream(session);
                    break;
                    
                case "STOP":
                case "END_STREAM":
                    handleEndStream(session);
                    break;
                    
                case "PING":
                    handlePing(session);
                    break;
                    
                case "CONFIG":
                    handleConfig(session, json);
                    break;
                    
                default:
                    log.warn("Session {}: Unknown message type: {}", sessionId, type);
                    sendMessage(session, WebSocketMessage.error(sessionId, "Unknown message type: " + type));
            }

        } catch (Exception e) {
            log.error("Session {}: Error parsing message: {}", sessionId, e.getMessage());
            sendMessage(session, WebSocketMessage.error(sessionId, "Invalid message format"));
        }
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) throws Exception {
        String sessionId = session.getId();
        ByteBuffer buffer = message.getPayload();
        byte[] audioData = new byte[buffer.remaining()];
        buffer.get(audioData);

        log.debug("Session {}: Received {} bytes of audio data", sessionId, audioData.length);

        // Update session activity
        sessionManager.updateSessionActivity(sessionId, audioData.length);

        // Start transcription if not already started
        if (!transcriptionService.isTranscriptionActive(sessionId)) {
            transcriptionService.startTranscription(session);
        }

        // Process audio data
        transcriptionService.processAudioData(session, audioData);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String sessionId = session.getId();
        log.info("Transcription WebSocket connection closed: {} ({})", sessionId, status);

        transcriptionService.handleDisconnection(session);
        sessionManager.unregisterSession(sessionId);
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        String sessionId = session.getId();
        log.error("Transcription WebSocket transport error for session {}: {}", 
                sessionId, exception.getMessage());

        try {
            transcriptionService.sendError(session, "Connection error: " + exception.getMessage());
            transcriptionService.handleDisconnection(session);
        } finally {
            sessionManager.unregisterSession(sessionId);
            if (session.isOpen()) {
                session.close(CloseStatus.SERVER_ERROR);
            }
        }
    }

    private void handleStartStream(WebSocketSession session) {
        String sessionId = session.getId();
        log.info("Session {}: Starting transcription stream", sessionId);
        
        transcriptionService.startTranscription(session);
        sessionManager.setStreamingState(sessionId, true);
    }

    private void handleEndStream(WebSocketSession session) {
        String sessionId = session.getId();
        log.info("Session {}: Ending transcription stream", sessionId);
        
        transcriptionService.endTranscription(session);
        sessionManager.setStreamingState(sessionId, false);
    }

    private void handlePing(WebSocketSession session) {
        sendMessage(session, WebSocketMessage.pong());
    }

    private void handleConfig(WebSocketSession session, JsonNode config) {
        String sessionId = session.getId();
        log.debug("Session {}: Received config: {}", sessionId, config);
        
        // Future: Handle configuration like language preference, sample rate, etc.
        sendMessage(session, WebSocketMessage.builder()
                .type("CONFIG_ACK")
                .sessionId(sessionId)
                .text(config.toString())
                .timestamp(System.currentTimeMillis())
                .build());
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

    private String truncatePayload(String payload) {
        return payload.length() > 100 ? payload.substring(0, 100) + "..." : payload;
    }
}
