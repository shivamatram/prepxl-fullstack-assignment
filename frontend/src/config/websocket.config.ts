import type { WebSocketConfig } from '@/types/websocket.types';

const getWebSocketUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_WS_URL;
  if (envUrl) {
    return envUrl;
  }
  
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.hostname}:8080/ws/audio`;
  }
  
  return 'ws://localhost:8080/ws/audio';
};

export const DEFAULT_WEBSOCKET_CONFIG: WebSocketConfig = {
  url: getWebSocketUrl(),
  reconnectAttempts: 3,
  reconnectInterval: 2000,
  pingInterval: 30000,
  connectionTimeout: 10000,
  binaryType: 'arraybuffer',
};

export const WEBSOCKET_CLOSE_CODES = {
  NORMAL: 1000,
  GOING_AWAY: 1001,
  PROTOCOL_ERROR: 1002,
  UNSUPPORTED_DATA: 1003,
  NO_STATUS: 1005,
  ABNORMAL: 1006,
  INVALID_PAYLOAD: 1007,
  POLICY_VIOLATION: 1008,
  MESSAGE_TOO_BIG: 1009,
  EXTENSION_REQUIRED: 1010,
  INTERNAL_ERROR: 1011,
  SERVICE_RESTART: 1012,
  TRY_AGAIN_LATER: 1013,
} as const;

export const getCloseReasonMessage = (code: number): string => {
  switch (code) {
    case WEBSOCKET_CLOSE_CODES.NORMAL:
      return 'Connection closed normally';
    case WEBSOCKET_CLOSE_CODES.GOING_AWAY:
      return 'Server is going away';
    case WEBSOCKET_CLOSE_CODES.PROTOCOL_ERROR:
      return 'Protocol error';
    case WEBSOCKET_CLOSE_CODES.UNSUPPORTED_DATA:
      return 'Unsupported data type';
    case WEBSOCKET_CLOSE_CODES.ABNORMAL:
      return 'Connection closed abnormally';
    case WEBSOCKET_CLOSE_CODES.INTERNAL_ERROR:
      return 'Internal server error';
    case WEBSOCKET_CLOSE_CODES.SERVICE_RESTART:
      return 'Service restarting';
    case WEBSOCKET_CLOSE_CODES.TRY_AGAIN_LATER:
      return 'Server overloaded, try again later';
    default:
      return `Connection closed with code ${code}`;
  }
};
