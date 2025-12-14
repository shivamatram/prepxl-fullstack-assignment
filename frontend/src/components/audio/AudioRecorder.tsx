'use client';

import { CSSProperties, useEffect, useCallback } from 'react';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { AudioControls } from './AudioControls';
import type { AudioRecorderProps, RecordingStatus, AudioError } from '@/types/audio.types';

const recorderContainerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: 'var(--spacing-6)',
  backgroundColor: 'var(--color-background-secondary)',
  borderRadius: 'var(--border-radius-xl)',
  border: '1px solid var(--color-border-light)',
};

const statusContainerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-3)',
  marginBottom: 'var(--spacing-4)',
};

const statusDotStyles: CSSProperties = {
  width: '12px',
  height: '12px',
  borderRadius: '50%',
  backgroundColor: 'var(--color-text-muted)',
};

const recordingDotStyles: CSSProperties = {
  ...statusDotStyles,
  backgroundColor: 'var(--color-error)',
  animation: 'pulse 1.5s ease-in-out infinite',
};

const pausedDotStyles: CSSProperties = {
  ...statusDotStyles,
  backgroundColor: 'var(--color-warning)',
};

const statusTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'var(--color-text-secondary)',
  textTransform: 'capitalize',
};

const durationStyles: CSSProperties = {
  fontSize: 'var(--font-size-3xl)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
  fontFamily: 'var(--font-family-mono)',
  marginBottom: 'var(--spacing-6)',
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const getStatusDotStyle = (status: RecordingStatus): CSSProperties => {
  switch (status) {
    case 'recording':
      return recordingDotStyles;
    case 'paused':
      return pausedDotStyles;
    default:
      return statusDotStyles;
  }
};

const getStatusLabel = (status: RecordingStatus): string => {
  switch (status) {
    case 'idle':
      return 'Ready to Record';
    case 'recording':
      return 'Recording...';
    case 'paused':
      return 'Paused';
    case 'stopped':
      return 'Recording Complete';
    default:
      return status;
  }
};

export const AudioRecorder = ({
  onAudioData,
  onAudioChunk,
  onStatusChange,
  onStreamChange,
  onError,
  mimeType,
  timeslice = 1000,
}: AudioRecorderProps): JSX.Element => {
  const {
    status,
    audioBlob,
    duration,
    error,
    stream,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  } = useAudioRecorder({
    mimeType,
    timeslice,
    onDataAvailable: onAudioChunk,
  });

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  useEffect(() => {
    onStreamChange?.(stream);
  }, [stream, onStreamChange]);

  useEffect(() => {
    if (error) {
      onError?.(error);
    }
  }, [error, onError]);

  useEffect(() => {
    if (audioBlob && status === 'stopped') {
      onAudioData?.(audioBlob);
    }
  }, [audioBlob, status, onAudioData]);

  const handleStart = useCallback(() => {
    startRecording();
  }, [startRecording]);

  const handleStop = useCallback(() => {
    stopRecording();
  }, [stopRecording]);

  const handlePause = useCallback(() => {
    pauseRecording();
  }, [pauseRecording]);

  const handleResume = useCallback(() => {
    resumeRecording();
  }, [resumeRecording]);

  const handleReset = useCallback(() => {
    resetRecording();
  }, [resetRecording]);

  return (
    <div style={recorderContainerStyles}>
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
      
      <div style={statusContainerStyles}>
        <div style={getStatusDotStyle(status)} />
        <span style={statusTextStyles}>{getStatusLabel(status)}</span>
      </div>

      <div style={durationStyles}>{formatDuration(duration)}</div>

      <AudioControls
        status={status}
        error={error}
        onStart={handleStart}
        onStop={handleStop}
        onPause={handlePause}
        onResume={handleResume}
        onReset={handleReset}
      />
    </div>
  );
};
