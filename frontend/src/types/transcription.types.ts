export type TranscriptionStatus = 'idle' | 'listening' | 'processing' | 'error';

export type TranscriptionMessageType = 
  | 'transcription_partial'
  | 'transcription_final'
  | 'transcription_error';

export interface TranscriptionMessage {
  type: TranscriptionMessageType;
  text: string;
  timestamp: number;
  sessionId?: string;
  confidence?: number;
  isFinal: boolean;
}

export interface TranscriptionEntry {
  id: string;
  text: string;
  timestamp: number;
  isFinal: boolean;
  confidence?: number;
}

export interface TranscriptionState {
  currentText: string;
  isPartial: boolean;
  history: TranscriptionEntry[];
  status: TranscriptionStatus;
  error: string | null;
}

export interface UseTranscriptionOptions {
  maxHistoryLength?: number;
  onTranscriptionUpdate?: (text: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
}

export interface UseTranscriptionReturn {
  currentText: string;
  isPartial: boolean;
  history: TranscriptionEntry[];
  status: TranscriptionStatus;
  error: string | null;
  processMessage: (event: MessageEvent) => void;
  clearHistory: () => void;
  reset: () => void;
}

export interface TranscriptionPanelProps {
  currentText: string;
  isPartial: boolean;
  history: TranscriptionEntry[];
  status: TranscriptionStatus;
  isRecording: boolean;
}

export interface TranscriptionTextProps {
  text: string;
  isPartial: boolean;
  status: TranscriptionStatus;
}

export interface TranscriptionHistoryProps {
  history: TranscriptionEntry[];
  maxHeight?: string;
}
