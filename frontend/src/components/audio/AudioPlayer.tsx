'use client';

import { CSSProperties, useRef, useState, useEffect, useCallback } from 'react';

interface AudioPlayerProps {
  audioBlob: Blob | null;
  onPlayStateChange?: (isPlaying: boolean) => void;
}

const playerContainerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-4)',
  padding: 'var(--spacing-4)',
  backgroundColor: 'var(--color-background)',
  borderRadius: 'var(--border-radius-lg)',
  border: '1px solid var(--color-border)',
};

const controlsRowStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-4)',
};

const playButtonStyles: CSSProperties = {
  width: '40px',
  height: '40px',
  borderRadius: '50%',
  backgroundColor: 'var(--color-primary)',
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: 'none',
  cursor: 'pointer',
  transition: 'all var(--transition-fast)',
  flexShrink: 0,
};

const progressContainerStyles: CSSProperties = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-3)',
};

const progressBarContainerStyles: CSSProperties = {
  flex: 1,
  height: '6px',
  backgroundColor: 'var(--color-border)',
  borderRadius: 'var(--border-radius-full)',
  cursor: 'pointer',
  position: 'relative',
};

const progressBarStyles: CSSProperties = {
  height: '100%',
  backgroundColor: 'var(--color-primary)',
  borderRadius: 'var(--border-radius-full)',
  transition: 'width 0.1s linear',
};

const timeStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-text-muted)',
  fontFamily: 'var(--font-family-mono)',
  minWidth: '45px',
};

const downloadButtonStyles: CSSProperties = {
  padding: 'var(--spacing-2) var(--spacing-4)',
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'var(--color-text-primary)',
  backgroundColor: 'var(--color-background-tertiary)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--border-radius-md)',
  cursor: 'pointer',
  transition: 'all var(--transition-fast)',
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
};

const PlayIcon = (): JSX.Element => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const PauseIcon = (): JSX.Element => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const DownloadIcon = (): JSX.Element => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" x2="12" y1="15" y2="3" />
  </svg>
);

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const AudioPlayer = ({
  audioBlob,
  onPlayStateChange,
}: AudioPlayerProps): JSX.Element | null => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      return () => {
        // Clean up the audio element source to prevent ERR_ABORTED
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = '';
          audioRef.current.load();
        }
        // Delay revocation to prevent net::ERR_ABORTED in some browsers
        // when the audio element is still cleaning up.
        // Increased delay to 5000ms to be safer.
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };
    }
    setAudioUrl(null);
  }, [audioBlob]);

  useEffect(() => {
    onPlayStateChange?.(isPlaying);
  }, [isPlaying, onPlayStateChange]);

  const handlePlayPause = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  }, [isPlaying]);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }
  }, []);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!audioRef.current || !duration) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = clickX / rect.width;
      const newTime = percentage * duration;

      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    },
    [duration]
  );

  const handleDownload = useCallback(() => {
    if (!audioBlob) return;

    const url = URL.createObjectURL(audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recording-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Delay revocation to ensure download starts
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [audioBlob]);

  if (!audioBlob || !audioUrl) {
    return null;
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div style={playerContainerStyles}>
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div style={controlsRowStyles}>
        <button
          style={playButtonStyles}
          onClick={handlePlayPause}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary)';
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>

        <div style={progressContainerStyles}>
          <span style={timeStyles}>{formatTime(currentTime)}</span>
          <div style={progressBarContainerStyles} onClick={handleProgressClick}>
            <div style={{ ...progressBarStyles, width: `${progress}%` }} />
          </div>
          <span style={timeStyles}>{formatTime(duration)}</span>
        </div>

        <button
          style={downloadButtonStyles}
          onClick={handleDownload}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-border)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-background-tertiary)';
          }}
        >
          <DownloadIcon />
          Download
        </button>
      </div>
    </div>
  );
};
