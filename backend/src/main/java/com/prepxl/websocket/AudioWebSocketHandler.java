package com.prepxl.websocket;

import java.io.IOException;
import java.nio.ByteBuffer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.BinaryMessage;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.AbstractWebSocketHandler;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepxl.dto.response.WebSocketMessage;
import com.prepxl.exception.AudioProcessingException;
import com.prepxl.service.AudioStreamService;
import com.prepxl.service.TranscriptionService;

@Component
public class AudioWebSocketHandler extends AbstractWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(AudioWebSocketHandler.class);

    private final WebSocketSessionManager sessionManager;
    private final AudioStreamService audioStreamService;
    private final TranscriptionService transcriptionService;
    private final ObjectMapper objectMapper;

    public AudioWebSocketHandler(
            WebSocketSessionManager sessionManager,
            AudioStreamService audioStreamService,
            TranscriptionService transcriptionService,
            ObjectMapper objectMapper) {
        this.sessionManager = sessionManager;
        this.audioStreamService = audioStreamService;
        this.transcriptionService = transcriptionService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String sessionId = session.getId();
        sessionManager.registerSession(session);
        
        WebSocketMessage connectedMessage = WebSocketMessage.connected(sessionId);
        sendMessage(session, connectedMessage);
        
        log.info("WebSocket connection established: {}", sessionId);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String sessionId = session.getId();
        String payload = message.getPayload();

        try {
            JsonNode jsonNode = objectMapper.readTree(payload);
            String type = jsonNode.has("type") ? jsonNode.get("type").asText() : "";

            switch (type) {
                case "stream_start" -> handleStreamStart(session, sessionId);
                case "stream_end" -> handleStreamEnd(session, sessionId);
                case "ping" -> handlePing(session);
                default -> log.debug("Received unknown message type: {} from session {}", type, sessionId);
            }
        } catch (Exception e) {
            log.error("Error parsing text message from session {}: {}", sessionId, e.getMessage());
            sendErrorMessage(session, sessionId, "Invalid message format");
        }
    }

    @Override
    protected void handleBinaryMessage(WebSocketSession session, BinaryMessage message) throws Exception {
        String sessionId = session.getId();
        ByteBuffer buffer = message.getPayload();
        byte[] audioData = new byte[buffer.remaining()];
        buffer.get(audioData);

        try {
            if (!audioStreamService.isStreaming(sessionId)) {
                audioStreamService.startStream(sessionId);
                transcriptionService.startTranscription(session);
            }

            // Process audio for storage/buffering
            audioStreamService.processAudioChunk(sessionId, audioData)
                    .exceptionally(throwable -> {
                        log.error("Async audio processing failed for session {}: {}", 
                                sessionId, throwable.getMessage());
                        try {
                            sendErrorMessage(session, sessionId, "Audio processing failed");
                        } catch (IOException e) {
                            log.error("Failed to send error message to session {}", sessionId);
                        }
                        return null;
                    });

            // Send audio to transcription service
            transcriptionService.processAudioData(session, audioData);

        } catch (AudioProcessingException e) {
            log.error("Audio processing error for session {}: {}", sessionId, e.getMessage());
            sendErrorMessage(session, sessionId, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error handling binary message for session {}: ", sessionId, e);
            sendErrorMessage(session, sessionId, "Unexpected error processing audio");
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        String sessionId = session.getId();
        log.error("Transport error for session {}: {}", sessionId, exception.getMessage());
        
        cleanupSession(sessionId);
        
        if (session.isOpen()) {
            session.close(CloseStatus.SERVER_ERROR);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        String sessionId = session.getId();
        log.info("WebSocket connection closed: {} (status: {})", sessionId, status);
        
        cleanupSession(sessionId);
    }

    private void handleStreamStart(WebSocketSession session, String sessionId) {
        audioStreamService.startStream(sessionId);
        transcriptionService.startTranscription(session);
        log.debug("Stream started for session: {}", sessionId);
    }

    private void handleStreamEnd(WebSocketSession session, String sessionId) {
        audioStreamService.endStream(sessionId);
        transcriptionService.stopTranscription(session);
        log.debug("Stream ended for session: {}", sessionId);
    }

    private void handlePing(WebSocketSession session) throws IOException {
        WebSocketMessage pongMessage = WebSocketMessage.pong();
        sendMessage(session, pongMessage);
    }

    private void sendMessage(WebSocketSession session, WebSocketMessage message) throws IOException {
        if (session.isOpen()) {
            String json = objectMapper.writeValueAsString(message);
            session.sendMessage(new TextMessage(json));
        }
    }

    private void sendErrorMessage(WebSocketSession session, String sessionId, String error) throws IOException {
        WebSocketMessage errorMessage = WebSocketMessage.error(sessionId, error);
        sendMessage(session, errorMessage);
    }

    private void cleanupSession(String sessionId) {
        audioStreamService.endStream(sessionId);
        audioStreamService.cleanupSession(sessionId);
        transcriptionService.cleanupSession(sessionId);
        sessionManager.unregisterSession(sessionId);
    }

    @Override
    public boolean supportsPartialMessages() {
        return false;
    }
}
