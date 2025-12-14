import { DEFAULT_WEBSOCKET_CONFIG, getCloseReasonMessage } from '@/config/websocket.config';
import type { 
  WebSocketConfig, 
  WebSocketClientOptions, 
  WebSocketError,
  WebSocketState 
} from '@/types/websocket.types';

export class WebSocketClient {
  private socket: WebSocket | null = null;
  private config: WebSocketConfig;
  private options: WebSocketClientOptions;
  private reconnectCount = 0;
  private reconnectTimeoutId: NodeJS.Timeout | null = null;
  private connectionTimeoutId: NodeJS.Timeout | null = null;
  private pingIntervalId: NodeJS.Timeout | null = null;
  private _state: WebSocketState = 'disconnected';
  private stateChangeCallback: ((state: WebSocketState) => void) | null = null;

  constructor(options: WebSocketClientOptions = {}) {
    this.config = { ...DEFAULT_WEBSOCKET_CONFIG, ...options.config };
    this.options = options;
  }

  get state(): WebSocketState {
    return this._state;
  }

  set state(newState: WebSocketState) {
    this._state = newState;
    this.stateChangeCallback?.(newState);
  }

  onStateChange(callback: (state: WebSocketState) => void): void {
    this.stateChangeCallback = callback;
  }

  connect(): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      console.log('[WebSocketClient] Already connected, skipping connect');
      return;
    }

    this.cleanup();
    this.state = 'connecting';

    try {
      const url = process.env.NEXT_PUBLIC_WS_URL || this.config.url;
      console.log('[WebSocketClient] Connecting to:', url);
      this.socket = new WebSocket(url);
      this.socket.binaryType = this.config.binaryType;

      this.setupConnectionTimeout();
      this.setupEventHandlers();
    } catch (error) {
      console.error('[WebSocketClient] Failed to create WebSocket:', error);
      this.handleError({
        code: -1,
        message: 'Failed to create WebSocket connection',
        timestamp: Date.now(),
      });
    }
  }

  disconnect(): void {
    this.cleanup();
    if (this.socket) {
      if (this.socket.readyState === WebSocket.OPEN) {
        this.socket.close(1000, 'Client disconnected');
      }
      this.socket = null;
    }
    this.state = 'disconnected';
    this.reconnectCount = 0;
  }

  send(data: ArrayBuffer | Blob | string): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }

    try {
      this.socket.send(data);
      return true;
    } catch {
      return false;
    }
  }

  async sendAudioChunk(chunk: Blob): Promise<boolean> {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.warn('[WebSocketClient] Cannot send chunk - socket not ready. State:', this.socket?.readyState);
      return false;
    }

    try {
      const arrayBuffer = await chunk.arrayBuffer();
      console.log('[WebSocketClient] Sending audio chunk:', arrayBuffer.byteLength, 'bytes');
      this.socket.send(arrayBuffer);
      return true;
    } catch (error) {
      console.error('[WebSocketClient] Error sending chunk:', error);
      return false;
    }
  }

  sendStreamStart(sessionId: string): boolean {
    return this.send(JSON.stringify({
      type: 'stream_start',
      sessionId,
      timestamp: Date.now(),
    }));
  }

  sendStreamEnd(sessionId: string): boolean {
    return this.send(JSON.stringify({
      type: 'stream_end',
      sessionId,
      timestamp: Date.now(),
    }));
  }

  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.onopen = () => {
      console.log('[WebSocketClient] Connection opened successfully');
      this.clearConnectionTimeout();
      this.state = 'connected';
      this.reconnectCount = 0;
      this.startPingInterval();
      this.options.onOpen?.();
    };

    this.socket.onclose = (event: CloseEvent) => {
      console.log('[WebSocketClient] Connection closed:', event.code, event.reason);
      this.clearPingInterval();
      this.clearConnectionTimeout();
      
      if (this.state !== 'disconnected') {
        this.state = 'disconnected';
        this.options.onClose?.(event);
        
        if (!event.wasClean && this.reconnectCount < this.config.reconnectAttempts) {
          this.scheduleReconnect();
        }
      }
    };

    this.socket.onerror = () => {
      this.handleError({
        code: -1,
        message: 'WebSocket connection error',
        timestamp: Date.now(),
      });
    };

    this.socket.onmessage = (event: MessageEvent) => {
      this.options.onMessage?.(event);
    };
  }

  private setupConnectionTimeout(): void {
    this.connectionTimeoutId = setTimeout(() => {
      if (this.socket?.readyState !== WebSocket.OPEN) {
        this.handleError({
          code: -2,
          message: 'Connection timeout',
          timestamp: Date.now(),
        });
        this.socket?.close();
      }
    }, this.config.connectionTimeout);
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeoutId) {
      clearTimeout(this.connectionTimeoutId);
      this.connectionTimeoutId = null;
    }
  }

  private startPingInterval(): void {
    this.pingIntervalId = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
      }
    }, this.config.pingInterval);
  }

  private clearPingInterval(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = null;
    }
  }

  private scheduleReconnect(): void {
    this.reconnectCount++;
    this.reconnectTimeoutId = setTimeout(() => {
      this.connect();
    }, this.config.reconnectInterval * this.reconnectCount);
  }

  private handleError(error: WebSocketError): void {
    this.state = 'error';
    this.options.onError?.(error);
  }

  private cleanup(): void {
    this.clearConnectionTimeout();
    this.clearPingInterval();
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }
  }

  getCloseReason(code: number): string {
    return getCloseReasonMessage(code);
  }
}

export const createWebSocketClient = (options?: WebSocketClientOptions): WebSocketClient => {
  return new WebSocketClient(options);
};
