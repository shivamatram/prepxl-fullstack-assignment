package com.prepxl.client;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import com.prepxl.config.DeepgramConfig;
import com.prepxl.dto.response.TranscriptionResponse;
import com.prepxl.exception.GeminiApiException;

import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

@Component
public class DeepgramApiClient {

    private static final Logger log = LoggerFactory.getLogger(DeepgramApiClient.class);

    private final WebClient webClient;
    private final DeepgramConfig config;
    private final AtomicInteger requestCounter = new AtomicInteger(0);

    public DeepgramApiClient(WebClient deepgramWebClient, DeepgramConfig config) {
        this.webClient = deepgramWebClient;
        this.config = config;
    }

    /**
     * Transcribe audio data using Deepgram API.
     */
    public Mono<TranscriptionResponse> transcribeAudio(String sessionId, byte[] audioData, boolean isFinal) {
        if (!config.isConfigured()) {
            return Mono.error(new GeminiApiException("Deepgram API not configured", sessionId));
        }

        int requestId = requestCounter.incrementAndGet();
        
        log.debug("Session {}: Sending audio chunk {} ({} bytes) to Deepgram API", 
                sessionId, requestId, audioData.length);

        return webClient.post()
                .uri(uriBuilder -> uriBuilder
                        .path("/listen")
                        .queryParam("model", config.getModel())
                        .queryParam("language", config.getLanguage())
                        .queryParam("punctuate", "true")
                        .queryParam("smart_format", "true")
                        .build())
                .header("Authorization", "Token " + config.getApiKey())
                .header("Content-Type", "audio/webm")
                .bodyValue(audioData)
                .retrieve()
                .bodyToMono(Map.class)
                .timeout(config.getTimeout())
                .retryWhen(Retry.backoff(config.getMaxRetries(), Duration.ofMillis(500))
                        .filter(this::isRetryableError)
                        .doBeforeRetry(signal -> log.warn("Session {}: Retrying request {} (attempt {})", 
                                sessionId, requestId, signal.totalRetries() + 1)))
                .map(response -> parseTranscriptionResponse(sessionId, response, isFinal))
                .doOnSuccess(response -> {
                    if (response.hasText()) {
                        log.debug("Session {}: Received transcription: {}", sessionId, truncateForLog(response.getText()));
                    }
                })
                .doOnError(error -> log.error("Session {}: Deepgram transcription failed: {}", 
                        sessionId, error.getMessage()))
                .onErrorResume(error -> {
                    log.error("Session {}: Error calling Deepgram API: {}", sessionId, error.getMessage());
                    return Mono.just(TranscriptionResponse.error(sessionId, error.getMessage()));
                });
    }

    @SuppressWarnings("unchecked")
    private TranscriptionResponse parseTranscriptionResponse(String sessionId, Map<String, Object> response, boolean isFinal) {
        try {
            Map<String, Object> results = (Map<String, Object>) response.get("results");
            if (results == null) {
                log.warn("Session {}: No results in Deepgram response", sessionId);
                return TranscriptionResponse.builder()
                        .sessionId(sessionId)
                        .text("")
                        .isFinal(false)
                        .timestamp(System.currentTimeMillis())
                        .build();
            }

            List<Map<String, Object>> channels = (List<Map<String, Object>>) results.get("channels");
            if (channels == null || channels.isEmpty()) {
                log.warn("Session {}: No channels in Deepgram response", sessionId);
                return TranscriptionResponse.builder()
                        .sessionId(sessionId)
                        .text("")
                        .isFinal(false)
                        .timestamp(System.currentTimeMillis())
                        .build();
            }

            Map<String, Object> channel = channels.get(0);
            List<Map<String, Object>> alternatives = (List<Map<String, Object>>) channel.get("alternatives");
            if (alternatives == null || alternatives.isEmpty()) {
                log.warn("Session {}: No alternatives in Deepgram response", sessionId);
                return TranscriptionResponse.builder()
                        .sessionId(sessionId)
                        .text("")
                        .isFinal(false)
                        .timestamp(System.currentTimeMillis())
                        .build();
            }

            Map<String, Object> alternative = alternatives.get(0);
            String transcript = (String) alternative.get("transcript");
            Double confidence = alternative.get("confidence") != null 
                    ? ((Number) alternative.get("confidence")).doubleValue() 
                    : 0.0;

            if (transcript == null || transcript.trim().isEmpty()) {
                return TranscriptionResponse.builder()
                        .sessionId(sessionId)
                        .text("")
                        .isFinal(false)
                        .timestamp(System.currentTimeMillis())
                        .build();
            }

            return TranscriptionResponse.builder()
                    .sessionId(sessionId)
                    .text(transcript.trim())
                    .isFinal(isFinal)
                    .timestamp(System.currentTimeMillis())
                    .confidence(confidence)
                    .build();

        } catch (Exception e) {
            log.error("Session {}: Error parsing Deepgram response: {}", sessionId, e.getMessage());
            return TranscriptionResponse.error(sessionId, "Failed to parse Deepgram response: " + e.getMessage());
        }
    }

    private boolean isRetryableError(Throwable error) {
        if (error instanceof org.springframework.web.reactive.function.client.WebClientResponseException ex) {
            int statusCode = ex.getStatusCode().value();
            // Retry on 429 (rate limit), 500, 502, 503, 504
            return statusCode == 429 || statusCode >= 500;
        }
        return false;
    }

    private String truncateForLog(String text) {
        if (text == null) return "null";
        return text.length() > 100 ? text.substring(0, 100) + "..." : text;
    }

    public boolean isConfigured() {
        return config.isConfigured();
    }
}
