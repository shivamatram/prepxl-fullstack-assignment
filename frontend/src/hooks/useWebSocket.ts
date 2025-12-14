'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { WebSocketClient } from '@/lib/websocket-client';
import type { 
  WebSocketState, 
  WebSocketError, 
  UseWebSocketOptions, 
  UseWebSocketReturn 
} from '@/types/websocket.types';
import { parseWebSocketMessage } from '@/types/websocket.types';

// Singleton WebSocket client to survive Fast Refresh
let globalClient: WebSocketClient | null = null;
let globalClientListeners: Set<(state: WebSocketState) => void> = new Set();
// Use a Map with stable keys to track message handlers per hook instance
let globalMessageHandlerRefs: Map<string, React.MutableRefObject<((event: MessageEvent) => void) | null>> = new Map();
let hookInstanceCounter = 0;

const getOrCreateClient = (): WebSocketClient => {
  if (!globalClient) {
    globalClient = new WebSocketClient({
      onOpen: () => {
        // Handled by state change listener
      },
      onClose: () => {
        // Handled by state change listener  
      },
      onError: () => {
        // Handled by state change listener
      },
      onMessage: (event) => {
        // Broadcast to all registered message handlers via refs
        globalMessageHandlerRefs.forEach((handlerRef) => {
          if (handlerRef.current) {
            handlerRef.current(event);
          }
        });
      },
    });
    
    globalClient.onStateChange((state) => {
      globalClientListeners.forEach(listener => listener(state));
    });
  }
  return globalClient;
};

export const useWebSocket = (options: UseWebSocketOptions = {}): UseWebSocketReturn => {
  const { 
    autoConnect = false, 
    onOpen, 
    onClose, 
    onError, 
    onMessage,
    onTranscription,
  } = options;

  const [state, setState] = useState<WebSocketState>('disconnected');
  const [error, setError] = useState<WebSocketError | null>(null);

  const optionsRef = useRef(options);
  const connectResolverRef = useRef<((value: boolean) => void) | null>(null);
  const instanceIdRef = useRef<string | null>(null);
  const messageHandlerRef = useRef<((event: MessageEvent) => void) | null>(null);

  // Get a stable instance ID for this hook
  if (!instanceIdRef.current) {
    instanceIdRef.current = `ws-hook-${++hookInstanceCounter}`;
  }

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // Update the message handler ref whenever onMessage or onTranscription changes
  useEffect(() => {
    messageHandlerRef.current = (event: MessageEvent) => {
      if (onMessage) {
        onMessage(event);
      }
      
      const transcriptionPayload = parseWebSocketMessage(event);
      if (transcriptionPayload && onTranscription) {
        onTranscription(transcriptionPayload);
      }
    };
  }, [onMessage, onTranscription]);

  // Initialize client and subscribe to state changes (run only once per hook instance)
  useEffect(() => {
    const client = getOrCreateClient();
    const instanceId = instanceIdRef.current!;

    // Register our handler ref (the ref itself is stable, its contents can change)
    globalMessageHandlerRefs.set(instanceId, messageHandlerRef);

    // Subscribe to state changes
    const stateListener = (newState: WebSocketState) => {
      setState(newState);
      
      // Resolve pending connection promise if any
      if (connectResolverRef.current) {
        if (newState === 'connected') {
          connectResolverRef.current(true);
          connectResolverRef.current = null;
        } else if (newState === 'error') {
          connectResolverRef.current(false);
          connectResolverRef.current = null;
        }
      }
    };
    
    globalClientListeners.add(stateListener);
    
    // Sync current state
    setState(client.state);

    if (autoConnect && client.state !== 'connected') {
      client.connect();
    }

    return () => {
      globalMessageHandlerRefs.delete(instanceId);
      globalClientListeners.delete(stateListener);
      // Don't disconnect on cleanup - keep connection alive
    };
  }, [autoConnect]); // Only depend on autoConnect, not on callbacks

  const connect = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      setError(null);
      
      if (!globalClient) {
        console.warn('[useWebSocket] No client available');
        resolve(false);
        return;
      }
      
      // If already connected, resolve immediately
      if (globalClient.state === 'connected') {
        console.log('[useWebSocket] Already connected');
        resolve(true);
        return;
      }
      
      // Store resolver to be called when state changes
      connectResolverRef.current = resolve;
      
      // Start connection
      console.log('[useWebSocket] Starting connection...');
      globalClient.connect();
      
      // Timeout after 5 seconds
      setTimeout(() => {
        if (connectResolverRef.current === resolve) {
          console.warn('[useWebSocket] Connection timeout');
          connectResolverRef.current = null;
          resolve(false);
        }
      }, 5000);
    });
  }, []);

  const disconnect = useCallback(() => {
    globalClient?.disconnect();
  }, []);

  const sendMessage = useCallback((data: ArrayBuffer | Blob | string): boolean => {
    if (!globalClient) {
      return false;
    }
    return globalClient.send(data);
  }, []);

  const sendAudioChunk = useCallback(async (chunk: Blob): Promise<boolean> => {
    if (!globalClient) {
      console.warn('[useWebSocket] No client available for sendAudioChunk');
      return false;
    }
    return globalClient.sendAudioChunk(chunk);
  }, []);

  const isConnected = state === 'connected';

  return {
    state,
    error,
    connect,
    disconnect,
    sendMessage,
    sendAudioChunk,
    isConnected,
  };
};
