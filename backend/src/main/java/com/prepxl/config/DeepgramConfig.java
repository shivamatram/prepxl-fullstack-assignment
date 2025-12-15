package com.prepxl.config;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class DeepgramConfig {

    @Value("${deepgram.api-key:}")
    private String apiKey;

    @Value("${deepgram.api-url:https://api.deepgram.com/v1}")
    private String apiUrl;

    @Value("${deepgram.model:nova-2}")
    private String model;

    @Value("${deepgram.language:en}")
    private String language;

    @Value("${deepgram.timeout-seconds:30}")
    private int timeoutSeconds;

    @Value("${deepgram.max-retries:3}")
    private int maxRetries;

    @Value("${deepgram.enabled:false}")
    private boolean enabled;

    @Bean
    public WebClient deepgramWebClient() {
        return WebClient.builder()
                .baseUrl(apiUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, "audio/webm")
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Token " + apiKey)
                .codecs(configurer -> configurer
                        .defaultCodecs()
                        .maxInMemorySize(16 * 1024 * 1024)) // 16MB buffer
                .build();
    }

    public String getApiKey() {
        return apiKey;
    }

    public String getApiUrl() {
        return apiUrl;
    }

    public String getModel() {
        return model;
    }

    public String getLanguage() {
        return language;
    }

    public Duration getTimeout() {
        return Duration.ofSeconds(timeoutSeconds);
    }

    public int getMaxRetries() {
        return maxRetries;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isEmpty() && enabled;
    }
}
