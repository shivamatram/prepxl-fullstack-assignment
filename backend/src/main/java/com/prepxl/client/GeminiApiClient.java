package com.prepxl.client;

import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import com.prepxl.config.GeminiConfig;
import com.prepxl.dto.response.TranscriptionResponse;
import com.prepxl.exception.GeminiApiException;

import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

@Component
public class GeminiApiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiApiClient.class);

    private final WebClient webClient;
    private final GeminiConfig config;
    private final Map<String, TranscriptionSession> activeSessions = new ConcurrentHashMap<>();
    private final AtomicInteger requestCounter = new AtomicInteger(0);
    
    @Autowired
    @Lazy
    private DeepgramApiClient deepgramApiClient;

    public GeminiApiClient(WebClient geminiWebClient, GeminiConfig config) {
        this.webClient = geminiWebClient;
        this.config = config;
    }

    /**
     * Transcribe audio data using Gemini API or Deepgram if enabled.
     * Sends audio as base64-encoded data and receives transcription response.
     */
    public Mono<TranscriptionResponse> transcribeAudio(String sessionId, byte[] audioData, boolean isFinal) {
        // Check if Deepgram is enabled and configured - use it as primary
        if (deepgramApiClient != null && deepgramApiClient.isConfigured()) {
            log.debug("Session {}: Using Deepgram API for transcription", sessionId);
            return deepgramApiClient.transcribeAudio(sessionId, audioData, isFinal);
        }
        
        // Demo mode - return mock transcription
        if (config.isDemoMode()) {
            log.debug("Session {}: Demo mode - returning mock transcription for {} bytes", sessionId, audioData.length);
            return Mono.just(createDemoResponse(sessionId, audioData.length, isFinal))
                    .delayElement(Duration.ofMillis(200)); // Simulate API delay
        }

        if (!config.isConfigured()) {
            return Mono.error(new GeminiApiException("Gemini API key not configured", sessionId));
        }

        String base64Audio = Base64.getEncoder().encodeToString(audioData);
        int requestId = requestCounter.incrementAndGet();
        
        log.debug("Session {}: Sending audio chunk {} ({} bytes) to Gemini API", 
                sessionId, requestId, audioData.length);

        Map<String, Object> requestBody = buildTranscriptionRequest(base64Audio, isFinal);

        return webClient.post()
                .uri(uriBuilder -> uriBuilder
                        .path("/models/{model}:generateContent")
                        .queryParam("key", config.getApiKey())
                        .build(config.getModel()))
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(Map.class)
                .timeout(config.getTimeout())
                .retryWhen(Retry.backoff(config.getMaxRetries(), Duration.ofMillis(500))
                        .filter(this::isRetryableError)
                        .doBeforeRetry(signal -> log.warn("Session {}: Retrying request {} (attempt {})", 
                                sessionId, requestId, signal.totalRetries() + 1)))
                .map(response -> parseTranscriptionResponse(sessionId, response, isFinal))
                .doOnSuccess(response -> log.debug("Session {}: Received transcription: {}", 
                        sessionId, truncateForLog(response.getText())))
                .doOnError(error -> log.error("Session {}: Transcription failed: {}", 
                        sessionId, error.getMessage()))
                .onErrorMap(error -> mapToGeminiException(error, sessionId));
    }

    /**
     * Stream audio chunks and receive transcription responses as they become available.
     */
    public Flux<TranscriptionResponse> streamTranscription(
            String sessionId, 
            Flux<byte[]> audioChunks,
            Consumer<TranscriptionResponse> partialCallback) {
        
        if (!config.isConfigured()) {
            return Flux.error(new GeminiApiException("Gemini API key not configured", sessionId));
        }

        TranscriptionSession session = new TranscriptionSession(sessionId);
        activeSessions.put(sessionId, session);

        return audioChunks
                .bufferTimeout(5, Duration.ofMillis(500)) // Buffer 5 chunks or timeout at 500ms
                .filter(chunks -> !chunks.isEmpty())
                .flatMap(chunks -> {
                    byte[] combined = combineChunks(chunks);
                    session.addProcessedBytes(combined.length);
                    
                    return transcribeAudio(sessionId, combined, false)
                            .doOnNext(response -> {
                                session.incrementChunkCount();
                                if (partialCallback != null) {
                                    partialCallback.accept(response);
                                }
                            });
                })
                .doOnComplete(() -> {
                    log.info("Session {}: Streaming completed. Processed {} chunks, {} bytes", 
                            sessionId, session.getChunkCount(), session.getTotalBytes());
                    activeSessions.remove(sessionId);
                })
                .doOnError(error -> {
                    log.error("Session {}: Streaming error: {}", sessionId, error.getMessage());
                    activeSessions.remove(sessionId);
                });
    }

    /**
     * Transcribe audio with streaming response from Gemini.
     */
    public Flux<TranscriptionResponse> transcribeAudioStreaming(String sessionId, byte[] audioData) {
        if (!config.isConfigured()) {
            return Flux.error(new GeminiApiException("Gemini API key not configured", sessionId));
        }

        String base64Audio = Base64.getEncoder().encodeToString(audioData);
        Map<String, Object> requestBody = buildStreamingRequest(base64Audio);

        return webClient.post()
                .uri(uriBuilder -> uriBuilder
                        .path("/models/{model}:streamGenerateContent")
                        .queryParam("key", config.getApiKey())
                        .queryParam("alt", "sse")
                        .build(config.getModel()))
                .bodyValue(requestBody)
                .retrieve()
                .bodyToFlux(Map.class)
                .timeout(config.getTimeout())
                .map(response -> parseStreamingResponse(sessionId, response))
                .filter(response -> response.getText() != null && !response.getText().isEmpty())
                .doOnError(error -> log.error("Session {}: Streaming transcription failed: {}", 
                        sessionId, error.getMessage()))
                .onErrorMap(error -> mapToGeminiException(error, sessionId));
    }

    /**
     * Cancel an active transcription session.
     */
    public void cancelSession(String sessionId) {
        TranscriptionSession session = activeSessions.remove(sessionId);
        if (session != null) {
            log.info("Session {}: Cancelled transcription session", sessionId);
        }
    }

    /**
     * Check if a session is active.
     */
    public boolean isSessionActive(String sessionId) {
        return activeSessions.containsKey(sessionId);
    }

    /**
     * Get active session count.
     */
    public int getActiveSessionCount() {
        return activeSessions.size();
    }

    private Map<String, Object> buildTranscriptionRequest(String base64Audio, boolean isFinal) {
        return Map.of(
                "contents", List.of(
                        Map.of(
                                "parts", List.of(
                                        Map.of(
                                                "inlineData", Map.of(
                                                        "mimeType", "audio/webm",
                                                        "data", base64Audio
                                                )
                                        ),
                                        Map.of(
                                                "text", "Transcribe this audio accurately. Return only the transcribed text without any additional commentary or formatting."
                                        )
                                )
                        )
                ),
                "generationConfig", Map.of(
                        "temperature", 0.1,
                        "topP", 0.95,
                        "maxOutputTokens", 8192
                ),
                "safetySettings", List.of(
                        Map.of("category", "HARM_CATEGORY_HARASSMENT", "threshold", "BLOCK_NONE"),
                        Map.of("category", "HARM_CATEGORY_HATE_SPEECH", "threshold", "BLOCK_NONE"),
                        Map.of("category", "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold", "BLOCK_NONE"),
                        Map.of("category", "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold", "BLOCK_NONE")
                )
        );
    }

    private Map<String, Object> buildStreamingRequest(String base64Audio) {
        return buildTranscriptionRequest(base64Audio, false);
    }

    @SuppressWarnings("unchecked")
    private TranscriptionResponse parseTranscriptionResponse(String sessionId, Map<String, Object> response, boolean isFinal) {
        try {
            List<Map<String, Object>> candidates = (List<Map<String, Object>>) response.get("candidates");
            if (candidates == null || candidates.isEmpty()) {
                return createEmptyResponse(sessionId, isFinal);
            }

            Map<String, Object> candidate = candidates.get(0);
            Map<String, Object> content = (Map<String, Object>) candidate.get("content");
            if (content == null) {
                return createEmptyResponse(sessionId, isFinal);
            }

            List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
            if (parts == null || parts.isEmpty()) {
                return createEmptyResponse(sessionId, isFinal);
            }

            String text = (String) parts.get(0).get("text");
            String finishReason = (String) candidate.get("finishReason");

            return TranscriptionResponse.builder()
                    .sessionId(sessionId)
                    .text(text != null ? text.trim() : "")
                    .isFinal(isFinal || "STOP".equals(finishReason))
                    .timestamp(Instant.now().toEpochMilli())
                    .confidence(0.95) // Gemini doesn't provide confidence, using default
                    .build();

        } catch (Exception e) {
            log.error("Session {}: Failed to parse Gemini response: {}", sessionId, e.getMessage());
            return createEmptyResponse(sessionId, isFinal);
        }
    }

    @SuppressWarnings("unchecked")
    private TranscriptionResponse parseStreamingResponse(String sessionId, Map<String, Object> response) {
        return parseTranscriptionResponse(sessionId, response, false);
    }

    private TranscriptionResponse createEmptyResponse(String sessionId, boolean isFinal) {
        return TranscriptionResponse.builder()
                .sessionId(sessionId)
                .text("")
                .isFinal(isFinal)
                .timestamp(Instant.now().toEpochMilli())
                .confidence(0.0)
                .build();
    }

    private boolean isRetryableError(Throwable error) {
        if (error instanceof WebClientResponseException) {
            WebClientResponseException webError = (WebClientResponseException) error;
            int status = webError.getStatusCode().value();
            String body = webError.getResponseBodyAsString();
            log.warn("HTTP error {}: {}", status, body.length() > 200 ? body.substring(0, 200) : body);
            return status == 429 || status == 500 || status == 502 || status == 503 || status == 504;
        }
        return error instanceof java.net.SocketException || 
               error instanceof java.net.SocketTimeoutException ||
               error instanceof java.io.IOException;
    }

    private Throwable mapToGeminiException(Throwable error, String sessionId) {
        if (error instanceof GeminiApiException) {
            return error;
        }
        
        if (error instanceof WebClientResponseException) {
            WebClientResponseException webError = (WebClientResponseException) error;
            int status = webError.getStatusCode().value();
            
            if (status == 401 || status == 403) {
                return new GeminiApiException("Invalid or expired Gemini API key", sessionId, error);
            } else if (status == 429) {
                return new GeminiApiException("Gemini API rate limit exceeded", sessionId, error);
            } else if (status >= 500) {
                return new GeminiApiException("Gemini API server error", sessionId, error);
            }
        }
        
        return new GeminiApiException("Transcription request failed: " + error.getMessage(), sessionId, error);
    }

    private byte[] combineChunks(List<byte[]> chunks) {
        int totalLength = chunks.stream().mapToInt(c -> c.length).sum();
        byte[] combined = new byte[totalLength];
        int offset = 0;
        for (byte[] chunk : chunks) {
            System.arraycopy(chunk, 0, combined, offset, chunk.length);
            offset += chunk.length;
        }
        return combined;
    }

    private String truncateForLog(String text) {
        if (text == null) return "null";
        return text.length() > 100 ? text.substring(0, 100) + "..." : text;
    }

    private static final String[] DEMO_PHRASES = {
        "Hello, this is a demo transcription.",
        "The audio streaming system is working correctly.",
        "This text demonstrates the real-time transcription feature.",
        "Welcome to the audio transcription demo.",
        "Your voice is being captured and processed.",
        "Testing one two three, microphone check.",
        "The WebSocket connection is functioning properly."
    };

    private TranscriptionResponse createDemoResponse(String sessionId, int audioSize, boolean isFinal) {
        // Generate demo text based on audio size to simulate varying responses
        int phraseIndex = (audioSize / 1000) % DEMO_PHRASES.length;
        String demoText = DEMO_PHRASES[phraseIndex];
        
        return TranscriptionResponse.builder()
                .sessionId(sessionId)
                .text(demoText)
                .isFinal(isFinal)
                .timestamp(Instant.now().toEpochMilli())
                .confidence(0.95)
                .build();
    }

    /**
     * Internal class to track transcription session state.
     */
    private static class TranscriptionSession {
        private final String sessionId;
        private final Instant startTime;
        private int chunkCount;
        private long totalBytes;

        TranscriptionSession(String sessionId) {
            this.sessionId = sessionId;
            this.startTime = Instant.now();
            this.chunkCount = 0;
            this.totalBytes = 0;
        }

        void incrementChunkCount() {
            this.chunkCount++;
        }

        void addProcessedBytes(long bytes) {
            this.totalBytes += bytes;
        }

        int getChunkCount() {
            return chunkCount;
        }

        long getTotalBytes() {
            return totalBytes;
        }

        @SuppressWarnings("unused")
        Duration getElapsed() {
            return Duration.between(startTime, Instant.now());
        }
    }
}
