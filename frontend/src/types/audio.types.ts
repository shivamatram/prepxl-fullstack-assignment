export type RecordingStatus = 'idle' | 'recording' | 'paused' | 'stopped';

export type AudioErrorType = 
  | 'permission_denied'
  | 'not_supported'
  | 'device_not_found'
  | 'unknown';

export interface AudioError {
  type: AudioErrorType;
  message: string;
}

export interface MediaStreamState {
  stream: MediaStream | null;
  isActive: boolean;
  error: AudioError | null;
}

export interface AudioRecorderState {
  status: RecordingStatus;
  audioBlob: Blob | null;
  audioChunks: Blob[];
  duration: number;
  error: AudioError | null;
}

export interface UseMediaStreamReturn {
  stream: MediaStream | null;
  isActive: boolean;
  error: AudioError | null;
  requestPermission: () => Promise<MediaStream | null>;
  stopStream: () => void;
}

export interface UseAudioRecorderReturn {
  status: RecordingStatus;
  audioBlob: Blob | null;
  audioChunks: Blob[];
  duration: number;
  error: AudioError | null;
  stream: MediaStream | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  resetRecording: () => void;
}

export interface AudioControlsProps {
  status: RecordingStatus;
  error: AudioError | null;
  onStart: () => void;
  onStop: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onReset?: () => void;
  disabled?: boolean;
}

export interface AudioRecorderProps {
  onAudioData?: (blob: Blob) => void;
  onAudioChunk?: (chunk: Blob) => void;
  onStatusChange?: (status: RecordingStatus) => void;
  onStreamChange?: (stream: MediaStream | null) => void;
  onError?: (error: AudioError) => void;
  mimeType?: string;
  timeslice?: number;
}

