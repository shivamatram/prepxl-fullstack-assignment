# System Architecture

## PrepXL – Real-Time Audio Streaming & Transcription System

This document describes the architecture of a real-time audio streaming and transcription system designed for low-latency speech-to-text conversion with live visual feedback.

---

## 1. System Overview

The system enables users to record audio from their browser microphone and receive live transcription results. The architecture follows a three-tier model:

1. **Presentation Layer** – Browser-based UI capturing audio and displaying results
2. **Application Layer** – Spring Boot server managing WebSocket connections and orchestrating transcription
3. **External Service Layer** – Google Gemini API performing speech-to-text conversion

The design prioritizes **real-time responsiveness** over batch processing, streaming audio in small chunks rather than waiting for complete recordings. This approach minimizes perceived latency and provides users with immediate feedback.

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                   BROWSER                                        │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐   │
│  │  Microphone  │───▶│ MediaRecorder│───▶│  WebSocket   │───▶│   Canvas     │   │
│  │   (Input)    │    │   (Encode)   │    │   Client     │    │ Visualizer   │   │
│  └──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘   │
│                                                │                     ▲           │
│                                                │ Binary Audio        │           │
│                                                ▼                     │           │
└────────────────────────────────────────────────┼─────────────────────┼───────────┘
                                                 │                     │
                              ══════════════════════════════════════════════
                                            WebSocket (TCP)
                              ══════════════════════════════════════════════
                                                 │                     │
┌────────────────────────────────────────────────┼─────────────────────┼───────────┐
│                              SPRING BOOT SERVER│                     │           │
│                                                ▼                     │           │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                        WebSocket Handler Layer                            │   │
│  │   ┌────────────────────┐         ┌────────────────────┐                  │   │
│  │   │ AudioWebSocket     │         │ TranscriptionWS    │                  │   │
│  │   │ Handler            │         │ Handler            │                  │   │
│  │   └─────────┬──────────┘         └─────────┬──────────┘                  │   │
│  └─────────────┼──────────────────────────────┼─────────────────────────────┘   │
│                │                              │                                  │
│                ▼                              ▼                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                          Service Layer                                    │   │
│  │   ┌────────────────────┐         ┌────────────────────┐                  │   │
│  │   │ AudioStream        │────────▶│ Transcription      │                  │   │
│  │   │ Service            │         │ Service            │                  │   │
│  │   └────────────────────┘         └─────────┬──────────┘                  │   │
│  └────────────────────────────────────────────┼─────────────────────────────┘   │
│                                               │                                  │
│                                               ▼                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                          Client Layer                                     │   │
│  │   ┌────────────────────┐         ┌────────────────────┐                  │   │
│  │   │ GeminiApiClient    │────────▶│ Gemini Service     │                  │   │
│  │   │ (HTTP/REST)        │         │ (Session Mgmt)     │                  │   │
│  │   └─────────┬──────────┘         └────────────────────┘                  │   │
│  └─────────────┼────────────────────────────────────────────────────────────┘   │
│                │                                                                 │
└────────────────┼─────────────────────────────────────────────────────────────────┘
                 │
                 │ HTTPS (REST API)
                 ▼
┌────────────────────────────────────────────────────────────────────────────────┐
│                           GOOGLE GEMINI API                                     │
│                                                                                 │
│   ┌─────────────────────────────────────────────────────────────────────────┐  │
│   │  generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash       │  │
│   │                                                                          │  │
│   │  • Accepts base64-encoded audio                                         │  │
│   │  • Returns transcription text                                           │  │
│   │  • Supports streaming responses (SSE)                                   │  │
│   └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                                 │
└────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Component Breakdown

### 3.1 Frontend (Next.js / TypeScript)

| Component | Responsibility |
|-----------|----------------|
| **AudioRecorder** | Manages MediaRecorder lifecycle, captures audio from getUserMedia |
| **WebSocketClient** | Establishes persistent connection, sends binary audio, receives JSON transcriptions |
| **AudioVisualizer** | Renders frequency data on Canvas at 60fps using requestAnimationFrame |
| **TranscriptionDisplay** | Updates UI with partial and final transcription text |

**Key Browser APIs Used:**
- `navigator.mediaDevices.getUserMedia()` – Microphone access
- `MediaRecorder` – Audio encoding (WebM/Opus)
- `AnalyserNode` – Real-time frequency analysis for visualization
- `WebSocket` – Bidirectional communication

### 3.2 Backend (Spring Boot 3.2)

| Component | Responsibility |
|-----------|----------------|
| **WebSocketConfig** | Registers WebSocket endpoints, configures message buffer sizes |
| **AudioWebSocketHandler** | Receives binary audio messages, manages session lifecycle |
| **TranscriptionWebSocketHandler** | Dedicated handler for transcription sessions |
| **AudioStreamService** | Buffers and validates incoming audio chunks |
| **TranscriptionService** | Coordinates transcription workflow, manages session state |
| **GeminiService** | Abstracts Gemini API interaction, handles retries |
| **GeminiApiClient** | HTTP client for Gemini REST API with reactive (WebFlux) calls |
| **WebSocketSessionManager** | Tracks active sessions, handles cleanup |

**Key Design Patterns:**
- **Handler Pattern** – Separate handlers for different WebSocket endpoints
- **Service Layer** – Business logic decoupled from transport concerns
- **Reactive Streams** – Non-blocking API calls using Project Reactor (Mono/Flux)

### 3.3 External API (Google Gemini)

The system uses Gemini 1.5 Flash for transcription:

- **Endpoint:** `POST /v1beta/models/gemini-1.5-flash:generateContent`
- **Input:** Base64-encoded audio with MIME type `audio/webm`
- **Output:** JSON containing transcribed text
- **Rate Limits:** Handled with exponential backoff retry

---

## 4. Audio Streaming Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  User    │     │ Browser  │     │ WebSocket│     │ Backend  │     │  Gemini  │
│  Speaks  │     │ Captures │     │ Sends    │     │ Buffers  │     │Transcribes│
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │                │
     │  Audio Wave    │                │                │                │
     │───────────────▶│                │                │                │
     │                │                │                │                │
     │                │  Encode WebM   │                │                │
     │                │  (250ms chunk) │                │                │
     │                │───────────────▶│                │                │
     │                │                │                │                │
     │                │                │ Binary Message │                │
     │                │                │───────────────▶│                │
     │                │                │                │                │
     │                │                │                │  Buffer 3      │
     │                │                │                │  chunks or     │
     │                │                │                │  500ms         │
     │                │                │                │───────────────▶│
     │                │                │                │                │
     │                │                │                │  Transcription │
     │                │                │                │◀───────────────│
     │                │                │                │                │
     │                │                │ JSON Response  │                │
     │                │                │◀───────────────│                │
     │                │                │                │                │
     │                │  Update UI     │                │                │
     │                │◀───────────────│                │                │
     │                │                │                │                │
     ▼                ▼                ▼                ▼                ▼
```

### Step-by-Step Flow:

1. **Capture** – User speaks; microphone captures raw PCM audio
2. **Encode** – MediaRecorder encodes audio as WebM/Opus in 250ms chunks
3. **Stream** – Each chunk is sent immediately as a WebSocket binary message
4. **Receive** – Backend WebSocket handler receives binary payload
5. **Buffer** – Audio chunks are buffered (3 chunks or 500ms threshold)
6. **Transcribe** – Buffered audio is base64-encoded and sent to Gemini API
7. **Response** – Gemini returns transcription text
8. **Deliver** – Result is pushed to client via WebSocket as JSON
9. **Display** – Frontend updates transcription panel in real-time

---

## 5. Transcription Flow

### Partial vs Final Transcriptions

| Type | When Sent | Purpose |
|------|-----------|---------|
| **Partial** | After each buffered chunk is processed | Provides immediate feedback; text may change |
| **Final** | When user stops recording | Consolidated, accurate transcription |

### Message Format (Server → Client)

```
Partial Transcription:
{
  "type": "transcription_partial",
  "sessionId": "abc123",
  "text": "Hello, how are",
  "timestamp": 1702500000000,
  "isFinal": false
}

Final Transcription:
{
  "type": "transcription_final",
  "sessionId": "abc123",
  "text": "Hello, how are you doing today?",
  "timestamp": 1702500005000,
  "confidence": 0.95,
  "isFinal": true
}
```

### State Machine

```
                    ┌─────────────────────────────────────┐
                    │                                     │
                    ▼                                     │
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐ │
│  IDLE   │───▶│ STARTED │───▶│STREAMING│───▶│ ENDING  │─┘
└─────────┘    └─────────┘    └─────────┘    └─────────┘
     ▲              │              │              │
     │              │              │              │
     └──────────────┴──────────────┴──────────────┘
                     (on error or disconnect)
```

---

## 6. Design Decisions & Trade-offs

### Why WebSocket over HTTP Polling / SSE?

| Approach | Latency | Bidirectional | Binary Support | Overhead |
|----------|---------|---------------|----------------|----------|
| HTTP Polling | High | No | No | High |
| Server-Sent Events | Medium | No (Server→Client only) | No | Low |
| **WebSocket** | **Low** | **Yes** | **Yes** | **Low** |

**Decision:** WebSocket provides the lowest latency for bidirectional binary streaming, essential for real-time audio.

### Why Buffer Before API Calls?

Sending every 250ms audio chunk individually to Gemini would:
- Exceed API rate limits rapidly
- Fragment context, reducing transcription accuracy
- Increase total API calls and cost

**Decision:** Buffer 3 chunks (~750ms of audio) before transcription. This balances latency against accuracy and cost.

### Why Non-Blocking (Reactive) Backend?

Traditional thread-per-request model would:
- Block threads waiting for Gemini API responses
- Limit concurrent sessions to thread pool size
- Risk thread exhaustion under load

**Decision:** Use Spring WebFlux with Project Reactor for non-blocking I/O. Threads are released while awaiting API responses.

### Why MediaRecorder WebM/Opus?

| Codec | Browser Support | Compression | Latency |
|-------|-----------------|-------------|---------|
| WAV (PCM) | Universal | None | Low |
| MP3 | Limited (encoding) | Good | High |
| **WebM/Opus** | **Chrome, Edge, Firefox** | **Excellent** | **Low** |

**Decision:** WebM/Opus provides efficient compression with low encoding latency and broad browser support.

---

## 7. Scalability & Performance Considerations

### Current Design Constraints

| Resource | Limit | Bottleneck |
|----------|-------|------------|
| WebSocket connections | ~10,000 per server (OS dependent) | File descriptors |
| Gemini API | Rate-limited by Google | External dependency |
| Memory per session | ~2MB (audio buffer + state) | JVM heap |

### Horizontal Scaling Strategy

```
                           ┌─────────────────┐
                           │  Load Balancer  │
                           │  (Sticky Sessions)│
                           └────────┬────────┘
                                    │
              ┌─────────────────────┼─────────────────────┐
              │                     │                     │
              ▼                     ▼                     ▼
       ┌─────────────┐       ┌─────────────┐       ┌─────────────┐
       │  Server 1   │       │  Server 2   │       │  Server N   │
       │  (Sessions  │       │  (Sessions  │       │  (Sessions  │
       │   1-1000)   │       │  1001-2000) │       │   N*1000)   │
       └─────────────┘       └─────────────┘       └─────────────┘
```

**Key Requirements for Scaling:**
- **Sticky Sessions** – WebSocket connections must route to the same server
- **Session Externalization** – Move session state to Redis for failover
- **API Key Pooling** – Distribute Gemini API calls across multiple keys

### Performance Optimizations

1. **Audio Compression** – WebM/Opus reduces bandwidth by ~90% vs raw PCM
2. **Binary WebSocket Messages** – No JSON serialization overhead for audio
3. **Async Processing** – Transcription runs in background executor pool
4. **Buffer Pooling** – Reuse byte arrays to reduce GC pressure

---

## 8. Error Handling & Resilience

### Error Categories

| Category | Example | Handling Strategy |
|----------|---------|-------------------|
| **Client Errors** | Microphone permission denied | UI notification, graceful degradation |
| **Network Errors** | WebSocket disconnect | Automatic reconnection with backoff |
| **API Errors** | Gemini rate limit (429) | Retry with exponential backoff |
| **Server Errors** | OutOfMemoryError | Circuit breaker, session cleanup |

### Retry Policy (Gemini API)

```
Attempt 1: Immediate
Attempt 2: 500ms delay
Attempt 3: 1000ms delay
Attempt 4: 2000ms delay
Max Attempts: 3
Retryable Status Codes: 429, 500, 502, 503, 504
```

### WebSocket Reconnection

```
┌─────────────┐     Disconnect     ┌─────────────┐
│  Connected  │──────────────────▶│Disconnected │
└─────────────┘                   └──────┬──────┘
      ▲                                  │
      │                                  │ Reconnect attempt
      │                                  ▼
      │                           ┌─────────────┐
      │                           │  Backoff    │
      │                           │  (1s, 2s,   │
      └───────────────────────────│   4s, 8s)   │
              Success             └─────────────┘
```

### Graceful Degradation

When Gemini API is unavailable:
1. Continue accepting audio (buffer locally)
2. Display "Transcription temporarily unavailable" message
3. Retry periodically in background
4. Process buffered audio when service recovers

---

## 9. Security Considerations

| Concern | Mitigation |
|---------|------------|
| API Key Exposure | Key stored server-side only; never sent to browser |
| WebSocket Origin | CORS configured to allow only trusted origins |
| Input Validation | Audio chunk size limits enforced (100B – 1MB) |
| Session Hijacking | Session IDs are server-generated UUIDs |
| DoS Protection | Max connections per IP; idle session timeout |

---

## 10. Future Enhancements

1. **Multi-Language Support** – Pass language hints to Gemini for improved accuracy
2. **Speaker Diarization** – Identify different speakers in the audio
3. **Persistent Storage** – Save transcriptions to database with search capability
4. **WebSocket Compression** – Enable permessage-deflate for text messages
5. **Edge Deployment** – Deploy backend closer to users via CDN edge functions

---

*This architecture document describes the system as designed. Implementation details may vary.*
