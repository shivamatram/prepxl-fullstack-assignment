# Demo Guide

## PrepXL – Real-Time Audio Streaming & Transcription System

This document provides instructions for recording a demonstration video of the application.

---

## 1. Demo Overview

The demonstration showcases the core functionality of the system:

- Capturing audio from the browser microphone
- Streaming audio to the backend via WebSocket
- Displaying a circular audio equalizer visualization
- Receiving and displaying live transcription from Gemini API

---

## 2. Prerequisites

Before recording, ensure the following are running:

| Component | URL | Status Check |
|-----------|-----|--------------|
| Backend (Spring Boot) | `http://localhost:8080` | Server logs show "Started Application" |
| Frontend (Next.js) | `http://localhost:3000` | Page loads without errors |

**Environment:**
- `GEMINI_API_KEY` must be set in the backend environment
- Browser: Chrome or Edge (recommended for best microphone support)
- Microphone: Connected and functional

---

## 3. Steps to Record the Demo

### Step 1: Start the Backend

Open a terminal in the `backend` directory:

```
# Windows PowerShell
$env:GEMINI_API_KEY="your-api-key"
java -jar target/audio-streaming-1.0.0.jar
```

Wait for the message: `Started Application in X seconds`

### Step 2: Start the Frontend

Open a second terminal in the `frontend` directory:

```
npm run dev
```

Wait for the message: `Ready in X ms`

### Step 3: Open the Application

1. Open Chrome or Edge
2. Navigate to `http://localhost:3000`
3. Position the browser window for screen capture

### Step 4: Begin Screen Recording

Start your screen recording software before interacting with the application.

### Step 5: Grant Microphone Permission

1. Click the **Start Recording** button
2. When prompted, click **Allow** to grant microphone access
3. The circular equalizer should appear and respond to ambient sound

### Step 6: Demonstrate Audio Capture

1. Speak clearly into the microphone
2. Observe the equalizer bars responding to your voice
3. Point out the visual feedback in the recording

### Step 7: Show Live Transcription

1. Continue speaking in clear, complete sentences
2. Observe partial transcription appearing in the transcription panel
3. Allow 1-2 seconds between sentences for transcription to process

**Suggested phrases to speak:**
- "Hello, this is a demonstration of real-time audio transcription."
- "The system captures audio from the microphone and sends it to the server."
- "Transcription results appear as I speak."

### Step 8: Stop Recording

1. Click the **Stop Recording** button
2. Observe the final transcription result
3. Optionally, click **Clear** to reset the display

### Step 9: End Screen Recording

Stop your screen recording software.

---

## 4. What Reviewers Should Notice

During the demo, the following behaviors demonstrate correct functionality:

| Feature | Expected Behavior |
|---------|-------------------|
| Microphone access | Browser prompts for permission; access is granted |
| Audio visualization | Equalizer bars animate in response to audio input |
| WebSocket connection | No connection errors; status indicates "connected" |
| Partial transcription | Text appears incrementally while speaking |
| Final transcription | Complete text displayed after stopping |
| UI responsiveness | No freezing or lag during recording |

---

## 5. Recommended Demo Duration

| Section | Duration |
|---------|----------|
| Application startup | 15–20 seconds |
| Microphone permission | 5–10 seconds |
| Audio capture with visualization | 30–45 seconds |
| Live transcription demonstration | 60–90 seconds |
| Stopping and reviewing results | 15–20 seconds |
| **Total** | **2–3 minutes** |

---

## 6. Recording Tips

### Audio Clarity

- Use a quiet environment to minimize background noise
- Speak at a moderate pace with clear pronunciation
- Position the microphone 6–12 inches from your mouth
- Test audio levels before the final recording

### Screen Focus

- Use a clean browser window without extensions visible
- Set browser zoom to 100% for consistent display
- Close unnecessary tabs and applications
- Disable notifications during recording

### Video Quality

- Record at 1080p resolution minimum
- Use a frame rate of 30fps or higher
- Ensure the entire application window is visible
- Consider highlighting mouse clicks if your software supports it

### Before Recording

- Clear any previous transcription results
- Refresh the page for a clean starting state
- Verify the backend is running and responsive
- Test the microphone with a brief recording

---

## 7. Troubleshooting

| Issue | Resolution |
|-------|------------|
| Microphone not detected | Check browser permissions in Settings > Privacy > Microphone |
| Equalizer not animating | Refresh the page; ensure microphone permission was granted |
| No transcription appearing | Verify `GEMINI_API_KEY` is set; check backend logs for errors |
| WebSocket connection failed | Confirm backend is running on port 8080 |
| Transcription delayed | Normal behavior; Gemini API may take 1-2 seconds to respond |

---

*Document prepared for demonstration purposes.*
