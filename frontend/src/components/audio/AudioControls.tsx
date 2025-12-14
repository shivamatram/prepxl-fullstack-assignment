'use client';

import { CSSProperties, useMemo } from 'react';
import type { AudioControlsProps } from '@/types/audio.types';

const controlsContainerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'var(--spacing-4)',
  padding: 'var(--spacing-6)',
};

const buttonBaseStyles: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'var(--spacing-2)',
  padding: 'var(--spacing-3) var(--spacing-6)',
  fontSize: 'var(--font-size-base)',
  fontWeight: 'var(--font-weight-medium)',
  borderRadius: 'var(--border-radius-lg)',
  border: 'none',
  cursor: 'pointer',
  transition: 'all var(--transition-fast)',
  minWidth: '120px',
};

const primaryButtonStyles: CSSProperties = {
  ...buttonBaseStyles,
  backgroundColor: 'var(--color-primary)',
  color: 'white',
};

const recordingButtonStyles: CSSProperties = {
  ...buttonBaseStyles,
  backgroundColor: 'var(--color-error)',
  color: 'white',
};

const secondaryButtonStyles: CSSProperties = {
  ...buttonBaseStyles,
  backgroundColor: 'var(--color-background-tertiary)',
  color: 'var(--color-text-primary)',
  border: '1px solid var(--color-border)',
};

const disabledButtonStyles: CSSProperties = {
  ...buttonBaseStyles,
  backgroundColor: 'var(--color-background-tertiary)',
  color: 'var(--color-text-muted)',
  cursor: 'not-allowed',
  opacity: 0.6,
};

const errorContainerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
  padding: 'var(--spacing-3) var(--spacing-4)',
  backgroundColor: '#fef2f2',
  borderRadius: 'var(--border-radius-md)',
  marginBottom: 'var(--spacing-4)',
};

const errorTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-error)',
};

const MicIcon = (): JSX.Element => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" x2="12" y1="19" y2="22" />
  </svg>
);

const StopIcon = (): JSX.Element => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

const PauseIcon = (): JSX.Element => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const PlayIcon = (): JSX.Element => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const ResetIcon = (): JSX.Element => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const AudioControls = ({
  status,
  error,
  onStart,
  onStop,
  onPause,
  onResume,
  onReset,
  disabled = false,
}: AudioControlsProps): JSX.Element => {
  const isRecording = status === 'recording';
  const isPaused = status === 'paused';
  const isStopped = status === 'stopped';
  const isIdle = status === 'idle';

  const primaryButton = useMemo(() => {
    if (disabled) {
      return (
        <button style={disabledButtonStyles} disabled>
          <MicIcon />
          Start Recording
        </button>
      );
    }

    if (isIdle || isStopped) {
      return (
        <button
          style={primaryButtonStyles}
          onClick={onStart}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary-hover)';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <MicIcon />
          {isStopped ? 'Record Again' : 'Start Recording'}
        </button>
      );
    }

    if (isRecording) {
      return (
        <button
          style={recordingButtonStyles}
          onClick={onStop}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = '0.9';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '1';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <StopIcon />
          Stop Recording
        </button>
      );
    }

    return null;
  }, [disabled, isIdle, isStopped, isRecording, onStart, onStop]);

  const pauseResumeButton = useMemo(() => {
    if (!onPause || !onResume || isIdle || isStopped || disabled) {
      return null;
    }

    if (isRecording) {
      return (
        <button
          style={secondaryButtonStyles}
          onClick={onPause}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-border)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-background-tertiary)';
          }}
        >
          <PauseIcon />
          Pause
        </button>
      );
    }

    if (isPaused) {
      return (
        <>
          <button
            style={primaryButtonStyles}
            onClick={onResume}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-primary-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--color-primary)';
            }}
          >
            <PlayIcon />
            Resume
          </button>
          <button
            style={recordingButtonStyles}
            onClick={onStop}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            <StopIcon />
            Stop
          </button>
        </>
      );
    }

    return null;
  }, [onPause, onResume, isIdle, isStopped, isRecording, isPaused, disabled, onStop]);

  const resetButton = useMemo(() => {
    if (!onReset || isIdle || disabled) {
      return null;
    }

    if (isStopped) {
      return (
        <button
          style={secondaryButtonStyles}
          onClick={onReset}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-border)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-background-tertiary)';
          }}
        >
          <ResetIcon />
          Reset
        </button>
      );
    }

    return null;
  }, [onReset, isIdle, isStopped, disabled]);

  return (
    <div>
      {error && (
        <div style={errorContainerStyles}>
          <span style={{ fontSize: '16px' }}>⚠️</span>
          <span style={errorTextStyles}>{error.message}</span>
        </div>
      )}
      <div style={controlsContainerStyles}>
        {primaryButton}
        {pauseResumeButton}
        {resetButton}
      </div>
    </div>
  );
};
