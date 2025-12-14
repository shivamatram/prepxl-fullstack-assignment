package com.prepxl.service;

import com.prepxl.dto.response.TranscriptionResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * Service interface for interacting with Gemini API for audio transcription.
 */
public interface GeminiService {

    /**
     * Transcribe a single audio chunk.
     *
     * @param sessionId the WebSocket session ID
     * @param audioData the audio data bytes
     * @param isFinal   whether this is the final chunk
     * @return a Mono containing the transcription response
     */
    Mono<TranscriptionResponse> transcribeChunk(String sessionId, byte[] audioData, boolean isFinal);

    /**
     * Stream transcription for continuous audio input.
     *
     * @param sessionId   the WebSocket session ID
     * @param audioChunks a Flux of audio data chunks
     * @return a Flux of transcription responses
     */
    Flux<TranscriptionResponse> streamTranscription(String sessionId, Flux<byte[]> audioChunks);

    /**
     * Start a transcription session for a client.
     *
     * @param sessionId the WebSocket session ID
     */
    void startSession(String sessionId);

    /**
     * End a transcription session for a client.
     *
     * @param sessionId the WebSocket session ID
     * @return a Mono containing the final transcription response
     */
    Mono<TranscriptionResponse> endSession(String sessionId);

    /**
     * Check if a transcription session is active.
     *
     * @param sessionId the WebSocket session ID
     * @return true if the session is active
     */
    boolean isSessionActive(String sessionId);

    /**
     * Get the accumulated transcription text for a session.
     *
     * @param sessionId the WebSocket session ID
     * @return the accumulated text
     */
    String getAccumulatedText(String sessionId);

    /**
     * Check if Gemini API is properly configured.
     *
     * @return true if configured
     */
    boolean isConfigured();
}
