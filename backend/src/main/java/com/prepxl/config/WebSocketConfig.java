package com.prepxl.config;

import com.prepxl.websocket.AudioWebSocketHandler;
import com.prepxl.websocket.TranscriptionWebSocketHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;
import org.springframework.web.socket.server.standard.ServletServerContainerFactoryBean;
import org.springframework.context.annotation.Bean;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final AudioWebSocketHandler audioWebSocketHandler;
    private final TranscriptionWebSocketHandler transcriptionWebSocketHandler;

    @Value("${websocket.max-text-message-size:65536}")
    private int maxTextMessageSize;

    @Value("${websocket.max-binary-message-size:1048576}")
    private int maxBinaryMessageSize;

    @Value("${websocket.max-session-idle-timeout:300000}")
    private long maxSessionIdleTimeout;

    @Value("${websocket.allowed-origins:http://localhost:3000}")
    private String[] allowedOrigins;

    public WebSocketConfig(AudioWebSocketHandler audioWebSocketHandler,
                          TranscriptionWebSocketHandler transcriptionWebSocketHandler) {
        this.audioWebSocketHandler = audioWebSocketHandler;
        this.transcriptionWebSocketHandler = transcriptionWebSocketHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Audio streaming endpoint
        registry.addHandler(audioWebSocketHandler, "/ws/audio")
                .setAllowedOrigins(allowedOrigins);
        
        // Transcription endpoint
        registry.addHandler(transcriptionWebSocketHandler, "/ws/transcribe")
                .setAllowedOrigins(allowedOrigins);
    }

    @Bean
    public ServletServerContainerFactoryBean createWebSocketContainer() {
        ServletServerContainerFactoryBean container = new ServletServerContainerFactoryBean();
        container.setMaxTextMessageBufferSize(maxTextMessageSize);
        container.setMaxBinaryMessageBufferSize(maxBinaryMessageSize);
        container.setMaxSessionIdleTimeout(maxSessionIdleTimeout);
        return container;
    }
}
