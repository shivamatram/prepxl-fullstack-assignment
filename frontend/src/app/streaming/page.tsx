'use client';

import { CSSProperties, useState, useCallback, useEffect } from 'react';
import { AudioRecorder, AudioPlayer } from '@/components/audio';
import { CircularEqualizer } from '@/components/visualizer';
import { TranscriptionPanel } from '@/components/transcription';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import type { RecordingStatus } from '@/types/audio.types';

const pageStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 'var(--spacing-8)',
  padding: 'var(--spacing-8) 0',
};

const headerStyles: CSSProperties = {
  textAlign: 'center',
  marginBottom: 'var(--spacing-4)',
};

const titleStyles: CSSProperties = {
  fontSize: 'var(--font-size-3xl)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
  marginBottom: 'var(--spacing-2)',
};

const descStyles: CSSProperties = {
  fontSize: 'var(--font-size-base)',
  color: 'var(--color-text-secondary)',
  maxWidth: '500px',
};

const mainContentStyles: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 'var(--spacing-8)',
  width: '100%',
  maxWidth: '1200px',
  alignItems: 'start',
};

const leftColumnStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 'var(--spacing-6)',
};

const rightColumnStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-6)',
};

const visualizerWrapperStyles: CSSProperties = {
  width: '100%',
  maxWidth: '350px',
  padding: 'var(--spacing-6)',
  backgroundColor: 'var(--color-background-secondary)',
  borderRadius: 'var(--border-radius-xl)',
  border: '1px solid var(--color-border-light)',
};

const recorderWrapperStyles: CSSProperties = {
  width: '100%',
  maxWidth: '500px',
};

const playerWrapperStyles: CSSProperties = {
  width: '100%',
  maxWidth: '500px',
};

const transcriptionWrapperStyles: CSSProperties = {
  width: '100%',
};

const infoCardStyles: CSSProperties = {
  width: '100%',
  padding: 'var(--spacing-4)',
  backgroundColor: 'var(--color-primary-light)',
  borderRadius: 'var(--border-radius-lg)',
  border: '1px solid var(--color-border-light)',
};

const infoTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-text-secondary)',
  textAlign: 'center',
};

const mobileStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 'var(--spacing-8)',
  width: '100%',
  maxWidth: '600px',
};

export default function StreamingPage(): JSX.Element {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const {
    currentText,
    isPartial,
    history,
    status: transcriptionStatus,
    isSupported,
    startListening,
    stopListening,
    reset: resetTranscription,
  } = useSpeechRecognition({
    continuous: true,
    interimResults: true,
    language: 'en-US',
  });

  console.log('[StreamingPage] currentText:', currentText, 'history length:', history.length);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleAudioData = useCallback((blob: Blob) => {
    setAudioBlob(blob);
  }, []);

  const handleStatusChange = useCallback((newStatus: RecordingStatus) => {
    setStatus(newStatus);
    if (newStatus === 'recording') {
      setAudioBlob(null);
      // Start speech recognition when recording starts
      if (isSupported) {
        startListening();
      }
    }
    if (newStatus === 'stopped') {
      // Stop speech recognition when recording stops
      stopListening();
    }
    if (newStatus === 'idle') {
      resetTranscription();
    }
  }, [resetTranscription, isSupported, startListening, stopListening]);

  const handleStreamChange = useCallback((newStream: MediaStream | null) => {
    setStream(newStream);
  }, []);

  const isRecordingActive = status === 'recording' || status === 'paused';

  const renderLeftColumn = () => (
    <>
      <div style={visualizerWrapperStyles}>
        <CircularEqualizer
          stream={stream}
          isActive={isRecordingActive}
          size={300}
        />
      </div>

      <div style={recorderWrapperStyles}>
        <AudioRecorder
          onAudioData={handleAudioData}
          onStatusChange={handleStatusChange}
          onStreamChange={handleStreamChange}
          timeslice={1000}
        />
      </div>

      {audioBlob && status === 'stopped' && (
        <div style={playerWrapperStyles}>
          <AudioPlayer audioBlob={audioBlob} />
        </div>
      )}
    </>
  );

  const renderRightColumn = () => (
    <>
      <div style={transcriptionWrapperStyles}>
        <TranscriptionPanel
          currentText={currentText}
          isPartial={isPartial}
          history={history}
          status={transcriptionStatus}
          isRecording={isRecordingActive}
        />
      </div>

      {status === 'idle' && (
        <div style={infoCardStyles}>
          <p style={infoTextStyles}>
            Click &quot;Start Recording&quot; to begin capturing audio from your microphone.
            Live transcriptions will appear here in real-time.
          </p>
        </div>
      )}
    </>
  );

  if (isMobile) {
    return (
      <div style={pageStyles}>
        <header style={headerStyles}>
          <h1 style={titleStyles}>Audio Streaming</h1>
          <p style={descStyles}>
            Record audio with real-time transcription.
          </p>
        </header>

        <div style={mobileStyles}>
          {renderLeftColumn()}
          {renderRightColumn()}
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyles}>
      <header style={headerStyles}>
        <h1 style={titleStyles}>Audio Streaming</h1>
        <p style={descStyles}>
          Record audio with real-time visualization and transcription.
        </p>
      </header>

      <div style={mainContentStyles}>
        <div style={leftColumnStyles}>
          {renderLeftColumn()}
        </div>
        <div style={rightColumnStyles}>
          {renderRightColumn()}
        </div>
      </div>
    </div>
  );
}
