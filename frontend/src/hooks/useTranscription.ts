'use client';

import { useState, useCallback, useRef } from 'react';
import { parseWebSocketMessage } from '@/types/websocket.types';
import type {
  TranscriptionEntry,
  TranscriptionStatus,
  UseTranscriptionOptions,
  UseTranscriptionReturn,
} from '@/types/transcription.types';

const generateEntryId = (): string => {
  return `entry_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

const DEFAULT_MAX_HISTORY = 100;

export const useTranscription = (
  options: UseTranscriptionOptions = {}
): UseTranscriptionReturn => {
  const {
    maxHistoryLength = DEFAULT_MAX_HISTORY,
    onTranscriptionUpdate,
    onError,
  } = options;

  const [currentText, setCurrentText] = useState('');
  const [isPartial, setIsPartial] = useState(false);
  const [history, setHistory] = useState<TranscriptionEntry[]>([]);
  const [status, setStatus] = useState<TranscriptionStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;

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

  const processMessage = useCallback(
    (event: MessageEvent) => {
      console.log('[useTranscription] Processing message:', event.data);
      const payload = parseWebSocketMessage(event);

      if (!payload) {
        console.log('[useTranscription] Could not parse payload');
        return;
      }

      console.log('[useTranscription] Parsed payload:', payload.type, payload.text);

      if (payload.type === 'transcription_error') {
        setStatus('error');
        setError(payload.text);
        optionsRef.current.onError?.(payload.text);
        return;
      }

      setStatus('listening');
      setError(null);

      if (payload.type === 'transcription_partial') {
        console.log('[useTranscription] Setting partial text:', payload.text);
        setCurrentText(payload.text);
        setIsPartial(true);
        optionsRef.current.onTranscriptionUpdate?.(payload.text, false);
      } else if (payload.type === 'transcription_final') {
        console.log('[useTranscription] Setting final text:', payload.text);
        setCurrentText(payload.text);
        setIsPartial(false);
        addToHistory(payload.text, true, payload.confidence);
        optionsRef.current.onTranscriptionUpdate?.(payload.text, true);
        
        setTimeout(() => {
          setCurrentText('');
        }, 100);
      }
    },
    [addToHistory]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const reset = useCallback(() => {
    setCurrentText('');
    setIsPartial(false);
    setHistory([]);
    setStatus('idle');
    setError(null);
  }, []);

  return {
    currentText,
    isPartial,
    history,
    status,
    error,
    processMessage,
    clearHistory,
    reset,
  };
};