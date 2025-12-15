export type WebSocketState = 'connecting' | 'connected' | 'disconnected' | 'error';

export type WebSocketMessageType = 
  | 'audio_chunk'
  | 'stream_start'
  | 'stream_end'
  | 'ping'
  | 'pong'
  | 'transcription_partial'
  | 'transcription_final'
  | 'transcription_error';

export interface WebSocketMessage {
  type: WebSocketMessageType;
  payload?: ArrayBuffer | string | null;
  timestamp: number;
  sessionId?: string;
}

export interface TranscriptionPayload {
  type: 'transcription_partial' | 'transcription_final' | 'transcription_error';
  text: string;
  timestamp: number;
  sessionId?: string;
  confidence?: number;
  isFinal: boolean;
}

export interface WebSocketError {
  code: number;
  message: string;
  timestamp: number;
}

export interface WebSocketConfig {
  url: string;
  reconnectAttempts: number;
  reconnectInterval: number;
  pingInterval: number;
  connectionTimeout: number;
  binaryType: BinaryType;
}

export interface WebSocketClientOptions {
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: WebSocketError) => void;
  onMessage?: (data: MessageEvent) => void;
  config?: Partial<WebSocketConfig>;
}

export interface UseWebSocketOptions {
  autoConnect?: boolean;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (error: WebSocketError) => void;
  onMessage?: (data: MessageEvent) => void;
  onTranscription?: (payload: TranscriptionPayload) => void;
}

export interface UseWebSocketReturn {
  state: WebSocketState;
  error: WebSocketError | null;
  connect: () => Promise<boolean>;
  disconnect: () => void;
  sendMessage: (data: ArrayBuffer | Blob | string) => boolean;
  sendAudioChunk: (chunk: Blob) => Promise<boolean>;
  isConnected: boolean;
}

export const isTranscriptionMessage = (data: unknown): data is TranscriptionPayload => {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const obj = data as Record<string, unknown>;
  return (
    obj.type === 'transcription_partial' ||
    obj.type === 'transcription_final' ||
    obj.type === 'transcription_error' ||
    obj.type === 'connected' ||
    obj.type === 'pong'
  ) && (typeof obj.text === 'string' || obj.type === 'connected' || obj.type === 'pong');
};

export const parseWebSocketMessage = (event: MessageEvent): TranscriptionPayload | null => {
  if (typeof event.data !== 'string') {
    return null;
  }
  
  try {
    const parsed = JSON.parse(event.data);
    if (isTranscriptionMessage(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

