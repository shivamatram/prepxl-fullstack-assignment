'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useMediaStream } from './useMediaStream';
import { useWebSocket } from './useWebSocket';
import type { 
  RecordingStatus, 
  AudioError, 
  UseAudioRecorderReturn 
} from '@/types/audio.types';

const getSupportedMimeType = (): string => {
  const mimeTypes = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/mp4',
    'audio/mpeg',
  ];

  for (const mimeType of mimeTypes) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return mimeType;
    }
  }

  return 'audio/webm';
};

const generateSessionId = (): string => {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

interface UseAudioRecorderOptions {
  mimeType?: string;
  timeslice?: number;
  onDataAvailable?: (chunk: Blob) => void;
  enableStreaming?: boolean;
}

export const useAudioRecorder = (
  options: UseAudioRecorderOptions = {}
): UseAudioRecorderReturn => {
  const { timeslice = 1000, onDataAvailable, enableStreaming = true } = options;

  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [duration, setDuration] = useState(0);
  const [recorderError, setRecorderError] = useState<AudioError | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef<number>(0);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const isStreamingRef = useRef(false);

  const { stream, error: streamError, requestPermission, stopStream } = useMediaStream();
  
  const handleWebSocketError = useCallback(() => {
    if (isStreamingRef.current) {
      setRecorderError({
        type: 'unknown',
        message: 'WebSocket connection error. Audio may not be streaming to server.',
      });
    }
  }, []);

  const { 
    connect: connectWebSocket, 
    disconnect: disconnectWebSocket, 
    sendAudioChunk,
    sendMessage,
    isConnected,
    state: wsState,
  } = useWebSocket({
    onError: handleWebSocketError,
  });

  const combinedError = recorderError || streamError;

  const clearDurationInterval = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  const startDurationTracking = useCallback(() => {
    startTimeRef.current = Date.now();
    durationIntervalRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
  }, []);

  const sendStreamStart = useCallback(() => {
    if (sessionIdRef.current && isConnected) {
      sendMessage(JSON.stringify({
        type: 'stream_start',
        sessionId: sessionIdRef.current,
        timestamp: Date.now(),
      }));
    }
  }, [isConnected, sendMessage]);

  const sendStreamEnd = useCallback(() => {
    if (sessionIdRef.current && isConnected) {
      sendMessage(JSON.stringify({
        type: 'stream_end',
        sessionId: sessionIdRef.current,
        timestamp: Date.now(),
      }));
    }
  }, [isConnected, sendMessage]);

  const handleChunkAvailable = useCallback(async (chunk: Blob) => {
    onDataAvailable?.(chunk);
    
    // Always try to send if streaming is enabled - sendAudioChunk handles connection state internally
    if (enableStreaming && isStreamingRef.current) {
      const sent = await sendAudioChunk(chunk);
      if (!sent) {
        console.warn('[AudioRecorder] Failed to send chunk, WebSocket may not be connected');
      }
    }
  }, [onDataAvailable, enableStreaming, sendAudioChunk]);

  const startRecording = useCallback(async (): Promise<void> => {
    setRecorderError(null);
    setAudioBlob(null);
    setAudioChunks([]);
    chunksRef.current = [];
    setDuration(0);

    // Get microphone permission first
    const currentStream = await requestPermission();
    if (!currentStream) {
      return;
    }

    // Connect to WebSocket if streaming is enabled
    if (enableStreaming) {
      sessionIdRef.current = generateSessionId();
      isStreamingRef.current = true;
      
      console.log('[AudioRecorder] Connecting to WebSocket...');
      // Wait for WebSocket to connect
      const connected = await connectWebSocket();
      console.log('[AudioRecorder] WebSocket connection result:', connected);
      if (!connected) {
        console.warn('[AudioRecorder] WebSocket connection failed, proceeding without streaming');
      } else {
        console.log('[AudioRecorder] WebSocket connected successfully');
      }
    }

    try {
      const mimeType = options.mimeType || getSupportedMimeType();
      const recorder = new MediaRecorder(currentStream, { mimeType });

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          setAudioChunks([...chunksRef.current]);
          handleChunkAvailable(event.data);
        }
      };

      recorder.onstop = async () => {
        clearDurationInterval();
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        setStatus('stopped');
        
        if (enableStreaming) {
          // Wait a moment for any pending chunks to be sent
          await new Promise(resolve => setTimeout(resolve, 500));
          sendStreamEnd();
          // Don't disconnect immediately - keep connection for transcription results
          // The connection will be reused for the next recording
          isStreamingRef.current = false;
        }
      };

      recorder.onerror = () => {
        clearDurationInterval();
        setRecorderError({
          type: 'unknown',
          message: 'An error occurred during recording.',
        });
        setStatus('stopped');
        
        if (enableStreaming) {
          isStreamingRef.current = false;
          // Don't disconnect - keep connection for next attempt
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(timeslice);
      setStatus('recording');
      startDurationTracking();
      
      if (enableStreaming) {
        sendStreamStart();
      }
    } catch {
      setRecorderError({
        type: 'not_supported',
        message: 'Failed to start recording. Your browser may not support this feature.',
      });
      if (enableStreaming) {
        disconnectWebSocket();
        isStreamingRef.current = false;
      }
    }
  }, [
    stream,
    requestPermission,
    options.mimeType,
    timeslice,
    handleChunkAvailable,
    clearDurationInterval,
    startDurationTracking,
    enableStreaming,
    connectWebSocket,
    disconnectWebSocket,
    sendStreamStart,
    sendStreamEnd,
  ]);

  const stopRecording = useCallback((): void => {
    clearDurationInterval();
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    
    stopStream();
    mediaRecorderRef.current = null;
  }, [stopStream, clearDurationInterval]);

  const pauseRecording = useCallback((): void => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      clearDurationInterval();
      setStatus('paused');
    }
  }, [clearDurationInterval]);

  const resumeRecording = useCallback((): void => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      startDurationTracking();
      setStatus('recording');
    }
  }, [startDurationTracking]);

  const resetRecording = useCallback((): void => {
    stopRecording();
    setStatus('idle');
    setAudioBlob(null);
    setAudioChunks([]);
    chunksRef.current = [];
    setDuration(0);
    setRecorderError(null);
    
    if (enableStreaming && isStreamingRef.current) {
      disconnectWebSocket();
      isStreamingRef.current = false;
    }
  }, [stopRecording, enableStreaming, disconnectWebSocket]);

  useEffect(() => {
    return () => {
      clearDurationInterval();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (isStreamingRef.current) {
        disconnectWebSocket();
      }
    };
  }, [clearDurationInterval, disconnectWebSocket]);

  return {
    status,
    audioBlob,
    audioChunks,
    duration,
    error: combinedError,
    stream,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  };
};
