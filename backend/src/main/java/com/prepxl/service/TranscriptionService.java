package com.prepxl.service;

import org.springframework.web.socket.WebSocketSession;

import com.prepxl.dto.response.TranscriptionResponse;

/**
 * Service interface for managing transcription sessions and delivering results to clients.
 */
public interface TranscriptionService {

    /**
     * Start a transcription session for a WebSocket client.
     *
     * @param session the WebSocket session
     */
    void startTranscription(WebSocketSession session);

    /**
     * Process incoming audio data and send transcription results.
     *
     * @param session   the WebSocket session
     * @param audioData the audio data bytes
     */
    void processAudioData(WebSocketSession session, byte[] audioData);

    /**
     * End a transcription session and send final results.
     *
     * @param session the WebSocket session
     */
    void endTranscription(WebSocketSession session);

    /**
     * Stop a transcription session (alias for endTranscription).
     *
     * @param session the WebSocket session
     */
    default void stopTranscription(WebSocketSession session) {
        endTranscription(session);
    }

    /**
     * Clean up resources for a session.
     *
     * @param sessionId the session ID
     */
    void cleanupSession(String sessionId);

    /**
     * Handle session disconnection and cleanup.
     *
     * @param session the WebSocket session
     */
    void handleDisconnection(WebSocketSession session);

    /**
     * Send a partial transcription result to the client.
     *
     * @param session  the WebSocket session
     * @param response the transcription response
     */
    void sendPartialResult(WebSocketSession session, TranscriptionResponse response);

    /**
     * Send a final transcription result to the client.
     *
     * @param session  the WebSocket session
     * @param response the transcription response
     */
    void sendFinalResult(WebSocketSession session, TranscriptionResponse response);

    /**
     * Send an error message to the client.
     *
     * @param session      the WebSocket session
     * @param errorMessage the error message
     */
    void sendError(WebSocketSession session, String errorMessage);

    /**
     * Check if transcription is active for a session.
     *
     * @param sessionId the session ID
     * @return true if transcription is active
     */
    boolean isTranscriptionActive(String sessionId);

    /**
     * Get the current transcription text for a session.
     *
     * @param sessionId the session ID
     * @return the current transcription text
     */
    String getCurrentTranscription(String sessionId);
}
