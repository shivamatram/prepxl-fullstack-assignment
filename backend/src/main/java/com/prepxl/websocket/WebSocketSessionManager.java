package com.prepxl.websocket;

import com.prepxl.model.SessionInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketSession;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionManager {

    private static final Logger log = LoggerFactory.getLogger(WebSocketSessionManager.class);

    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, SessionInfo> sessionInfoMap = new ConcurrentHashMap<>();

    public void registerSession(WebSocketSession session) {
        String sessionId = session.getId();
        sessions.put(sessionId, session);
        sessionInfoMap.put(sessionId, SessionInfo.create(sessionId));
        log.info("Session registered: {}", sessionId);
    }

    public void unregisterSession(String sessionId) {
        sessions.remove(sessionId);
        SessionInfo info = sessionInfoMap.remove(sessionId);
        if (info != null) {
            log.info("Session unregistered: {} (received {} bytes in {} chunks)",
                    sessionId, info.getTotalBytesReceived(), info.getTotalChunksReceived());
        }
    }

    public Optional<WebSocketSession> getSession(String sessionId) {
        return Optional.ofNullable(sessions.get(sessionId));
    }

    public Optional<SessionInfo> getSessionInfo(String sessionId) {
        return Optional.ofNullable(sessionInfoMap.get(sessionId));
    }

    public boolean isSessionActive(String sessionId) {
        WebSocketSession session = sessions.get(sessionId);
        return session != null && session.isOpen();
    }

    public void updateSessionActivity(String sessionId, long bytesReceived) {
        SessionInfo info = sessionInfoMap.get(sessionId);
        if (info != null) {
            info.addBytes(bytesReceived);
        }
    }

    public void setStreamingState(String sessionId, boolean streaming) {
        SessionInfo info = sessionInfoMap.get(sessionId);
        if (info != null) {
            info.setStreaming(streaming);
            log.debug("Session {} streaming state: {}", sessionId, streaming);
        }
    }

    public Collection<String> getActiveSessionIds() {
        return sessions.keySet();
    }

    public int getActiveSessionCount() {
        return sessions.size();
    }

    public void cleanupInactiveSessions() {
        sessions.entrySet().removeIf(entry -> {
            if (!entry.getValue().isOpen()) {
                String sessionId = entry.getKey();
                sessionInfoMap.remove(sessionId);
                log.info("Cleaned up inactive session: {}", sessionId);
                return true;
            }
            return false;
        });
    }
}

