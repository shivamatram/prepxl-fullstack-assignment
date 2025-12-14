# PrepXL – Real-Time Audio Streaming & Transcription System

A production-grade full-stack application demonstrating real-time audio capture, streaming, and live speech-to-text transcription with an interactive audio visualization interface.

---

## Overview

This system captures audio from the browser microphone, streams it in real-time to a Spring Boot backend via WebSocket, and transcribes the audio using Google's Gemini API. The application features a circular audio equalizer that visualizes frequency data in real-time, providing users with immediate visual feedback during recording sessions.

The architecture prioritizes low-latency communication, efficient audio processing, and a responsive user experience—key requirements for production audio streaming applications.

---

## Key Features

- **Real-Time Audio Streaming** – Captures microphone input using the Web Audio API and streams binary audio data over WebSocket with minimal latency
- **Live Transcription** – Integrates with Google Gemini API for speech-to-text, supporting both partial (interim) and final transcription results
- **Circular Audio Equalizer** – Canvas-based visualization rendering frequency bars in a radial pattern, updated at 60fps during recording
- **Session Management** – Handles WebSocket lifecycle, audio buffering, and graceful error recovery
- **Responsive UI** – Clean, modern interface with recording controls, status indicators, and transcription display

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, TypeScript, Web Audio API, Canvas |
| Backend | Spring Boot 3.2, WebSocket, WebFlux |
| Transcription | Google Gemini 1.5 Flash API |
| Build Tools | npm, Maven |

---

## System Workflow

```
┌─────────────────┐     WebSocket      ┌─────────────────┐     HTTP/REST     ┌─────────────────┐
│                 │   Binary Audio     │                 │    Audio Data     │                 │
│    Frontend     │ ────────────────▶  │    Backend      │ ────────────────▶ │   Gemini API    │
│   (Next.js)     │                    │  (Spring Boot)  │                   │                 │
│                 │ ◀────────────────  │                 │ ◀──────────────── │                 │
└─────────────────┘   Transcription    └─────────────────┘   Transcription   └─────────────────┘
                        JSON                                    Response
```

1. User grants microphone permission and starts recording
2. Audio is captured via Web Audio API and encoded as WebM
3. Binary audio chunks are streamed to the backend over WebSocket
4. Backend buffers chunks and forwards to Gemini API for transcription
5. Transcription results (partial/final) are pushed back to the client
6. UI updates the transcription display and visualizer in real-time

---

## Project Structure

```
prepxl-fullstack-assignment/
├── frontend/                    # Next.js Application
│   ├── src/
│   │   ├── app/                 # App Router pages
│   │   ├── components/          # React components
│   │   │   ├── AudioRecorder/   # Recording controls & logic
│   │   │   ├── AudioVisualizer/ # Circular equalizer canvas
│   │   │   └── Transcription/   # Transcription display
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── useAudioRecorder.ts
│   │   │   ├── useWebSocket.ts
│   │   │   └── useAudioVisualizer.ts
│   │   └── lib/                 # Utilities & types
│   └── package.json
│
├── backend/                     # Spring Boot Application
│   ├── src/main/java/com/prepxl/
│   │   ├── config/              # WebSocket, CORS, Async config
│   │   ├── websocket/           # WebSocket handlers
│   │   ├── service/             # Business logic
│   │   ├── client/              # Gemini API client
│   │   └── dto/                 # Data transfer objects
│   ├── src/main/resources/
│   │   └── application.yml      # Application configuration
│   └── pom.xml
│
└── README.md
```

---

## Setup & Run Instructions

### Prerequisites

- Node.js 18+ and npm
- Java 17+ (JDK 21 or 23 recommended)
- Google Gemini API key

### Backend Setup

```bash
# Navigate to backend directory
cd backend

# Set environment variable for Gemini API
# Windows PowerShell:
$env:GEMINI_API_KEY="your-api-key-here"

# macOS/Linux:
export GEMINI_API_KEY="your-api-key-here"

# Build and run
./mvnw spring-boot:run

# Or run the packaged JAR
./mvnw package -DskipTests
java -jar target/audio-streaming-1.0.0.jar
```

The backend starts on `http://localhost:8080`

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend starts on `http://localhost:3000`

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google Gemini API key for transcription | Yes |

---

## How to Use the Application

1. Open `http://localhost:3000` in a modern browser (Chrome/Edge recommended)
2. Click **"Start Recording"** and grant microphone permission when prompted
3. Speak into your microphone – observe the circular equalizer responding to audio
4. Watch the transcription panel update with partial results as you speak
5. Click **"Stop Recording"** to end the session and receive final transcription
6. Use **"Clear"** to reset the transcription display

---

## Notes for Reviewers

### Architecture Decisions

- **WebSocket over HTTP Polling** – Chosen for true bidirectional, low-latency streaming. Audio data is sent as binary messages to minimize overhead.

- **Chunk-Based Streaming** – Audio is streamed in small chunks rather than buffered entirely, enabling real-time transcription without waiting for recording completion.

- **Reactive Backend** – Spring WebFlux with Project Reactor handles non-blocking API calls to Gemini, preventing thread exhaustion under concurrent sessions.

- **Canvas for Visualization** – Direct Canvas 2D rendering provides better performance than DOM manipulation for 60fps animations.

### Real-Time Streaming Implementation

- MediaRecorder API captures audio in WebM format with Opus codec
- Chunks are emitted every 250ms and immediately sent over WebSocket
- Backend buffers 3 chunks or 500ms (whichever comes first) before API calls
- Partial transcription results provide immediate feedback to users
- Final results are delivered when the user stops recording

### Error Handling

- Graceful WebSocket reconnection with exponential backoff
- API rate limit handling with retry logic
- User-friendly error messages for microphone permission issues
- Session cleanup on unexpected disconnections

---

## License

This project was developed as a technical demonstration. All rights reserved.
