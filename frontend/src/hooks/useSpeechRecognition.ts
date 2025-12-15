'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  TranscriptionEntry,
  TranscriptionStatus,
} from '@/types/transcription.types';

// TypeScript declarations for Web Speech API
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

const generateEntryId = (): string => {
  return `entry_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

export interface UseSpeechRecognitionOptions {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxHistoryLength?: number;
  onTranscriptionUpdate?: (text: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
}

export interface UseSpeechRecognitionReturn {
  currentText: string;
  isPartial: boolean;
  history: TranscriptionEntry[];
  status: TranscriptionStatus;
  error: string | null;
  isSupported: boolean;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  clearHistory: () => void;
  reset: () => void;
}

const DEFAULT_MAX_HISTORY = 100;
const MAX_RESTART_ATTEMPTS = 5;
const RESTART_DELAY_MS = 1000;

export const useSpeechRecognition = (
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn => {
  const {
    language = 'en-US',
    continuous = true,
    interimResults = true,
    maxHistoryLength = DEFAULT_MAX_HISTORY,
    onTranscriptionUpdate,
    onError,
  } = options;

  const [currentText, setCurrentText] = useState('');
  const [isPartial, setIsPartial] = useState(false);
  const [history, setHistory] = useState<TranscriptionEntry[]>([]);
  const [status, setStatus] = useState<TranscriptionStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isManualStopRef = useRef(false);
  const restartAttemptsRef = useRef(0);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check for browser support
  useEffect(() => {
    const SpeechRecognitionAPI = 
      typeof window !== 'undefined' 
        ? window.SpeechRecognition || window.webkitSpeechRecognition 
        : null;
    setIsSupported(!!SpeechRecognitionAPI);
  }, []);

  const addToHistory = useCallback(
    (text: string, isFinal: boolean, confidence?: number) => {
      if (!text.trim()) return;

      const entry: TranscriptionEntry = {
        id: generateEntryId(),
        text: text.trim(),
        timestamp: Date.now(),
        isFinal,
        confidence,
      };

      setHistory((prev) => {
        const updated = [...prev, entry];
        if (updated.length > maxHistoryLength) {
          return updated.slice(-maxHistoryLength);
        }
        return updated;
      });
    },
    [maxHistoryLength]
  );

  const startListening = useCallback(() => {
    if (!isSupported) {
      const errorMsg = 'Speech recognition is not supported in this browser';
      setError(errorMsg);
      onError?.(errorMsg);
      return;
    }

    // Clean up any existing instance
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore errors during cleanup
      }
    }

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionAPI();

    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('[SpeechRecognition] Started listening');
      setIsListening(true);
      setStatus('listening');
      setError(null);
      isManualStopRef.current = false;
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence;

        if (result.isFinal) {
          finalTranscript += transcript;
          console.log('[SpeechRecognition] Final:', transcript, 'Confidence:', confidence);
          
          // Add to history
          addToHistory(transcript, true, confidence);
          onTranscriptionUpdate?.(transcript, true);
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        setCurrentText(finalTranscript);
        setIsPartial(false);
        // Clear after a short delay
        setTimeout(() => setCurrentText(''), 100);
      } else if (interimTranscript) {
        console.log('[SpeechRecognition] Interim:', interimTranscript);
        setCurrentText(interimTranscript);
        setIsPartial(true);
        onTranscriptionUpdate?.(interimTranscript, false);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('[SpeechRecognition] Error:', event.error);
      
      // Don't treat these as errors - they're normal browser behavior
      if (
        event.error === 'no-speech' || 
        event.error === 'aborted' ||
        event.error === 'network'
      ) {
        // These are expected errors in normal operation, don't change state
        return;
      }

      // Only set error for unexpected issues
      const errorMsg = `Speech recognition error: ${event.error}`;
      setError(errorMsg);
      setStatus('error');
      onError?.(errorMsg);
    };

    recognition.onend = () => {
      console.log('[SpeechRecognition] Ended, manual stop:', isManualStopRef.current);
      
      // If manually stopped or reached max restart attempts, stop trying
      if (isManualStopRef.current || restartAttemptsRef.current >= MAX_RESTART_ATTEMPTS) {
        if (restartAttemptsRef.current >= MAX_RESTART_ATTEMPTS) {
          console.log(`[SpeechRecognition] Reached max restart attempts (${MAX_RESTART_ATTEMPTS}), giving up`);
        }
        setIsListening(false);
        setStatus('idle');
        restartAttemptsRef.current = 0;
        return;
      }
      
      // Should continue and restart
      if (continuous && isListening) {
        console.log(`[SpeechRecognition] Scheduling restart after delay (attempt ${restartAttemptsRef.current + 1}/${MAX_RESTART_ATTEMPTS})...`);
        
        // Clean up any existing timeout
        if (restartTimeoutRef.current) {
          clearTimeout(restartTimeoutRef.current);
        }
        
        // Add a delay before attempting to restart
        restartTimeoutRef.current = setTimeout(() => {
          // Check if still listening and not manually stopped before restart
          if (isListening && !isManualStopRef.current) {
            console.log('[SpeechRecognition] Restarting after delay...');
            restartAttemptsRef.current += 1;
            
            try {
              recognition.start();
            } catch (e) {
              console.error('[SpeechRecognition] Failed to restart:', e);
              setIsListening(false);
              setStatus('idle');
              restartAttemptsRef.current = 0;
            }
          } else {
            // Conditions changed during the delay
            restartAttemptsRef.current = 0;
            setIsListening(false);
            setStatus('idle');
          }
          
          restartTimeoutRef.current = null;
        }, RESTART_DELAY_MS);
      } else {
        setIsListening(false);
        setStatus('idle');
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (e) {
      console.error('[SpeechRecognition] Failed to start:', e);
      const errorMsg = 'Failed to start speech recognition';
      setError(errorMsg);
      onError?.(errorMsg);
    }
  }, [isSupported, continuous, interimResults, language, addToHistory, onTranscriptionUpdate, onError, isListening]);

  const stopListening = useCallback(() => {
    console.log('[SpeechRecognition] Stopping...');
    isManualStopRef.current = true;
    
    // Clear any pending restart timeout
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    
    // Reset restart counter
    restartAttemptsRef.current = 0;
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore errors during stop
      }
    }
    
    setIsListening(false);
    setStatus('idle');
    setCurrentText('');
    setIsPartial(false);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const reset = useCallback(() => {
    stopListening();
    setCurrentText('');
    setIsPartial(false);
    setHistory([]);
    setStatus('idle');
    setError(null);
  }, [stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Clean up any pending restart timeout
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }
      
      // Reset restart attempts
      restartAttemptsRef.current = 0;
      
      // Stop recognition if active
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore errors during cleanup
        }
      }
    };
  }, []);

  return {
    currentText,
    isPartial,
    history,
    status,
    error,
    isSupported,
    isListening,
    startListening,
    stopListening,
    clearHistory,
    reset,
  };
};
