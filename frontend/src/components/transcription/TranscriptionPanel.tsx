'use client';

import { CSSProperties } from 'react';
import { TranscriptionText } from './TranscriptionText';
import { TranscriptionHistory } from './TranscriptionHistory';
import type { TranscriptionPanelProps } from '@/types/transcription.types';

const panelStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-6)',
  padding: 'var(--spacing-6)',
  backgroundColor: 'var(--color-background-secondary)',
  borderRadius: 'var(--border-radius-xl)',
  border: '1px solid var(--color-border-light)',
  width: '100%',
};

const headerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
};

const titleStyles: CSSProperties = {
  fontSize: 'var(--font-size-lg)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
};

const statusContainerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
};

const statusDotStyles = (isActive: boolean): CSSProperties => ({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: isActive ? 'var(--color-success)' : 'var(--color-text-muted)',
  transition: 'background-color 0.2s ease',
});

const statusTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-xs)',
  color: 'var(--color-text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const dividerStyles: CSSProperties = {
  height: '1px',
  backgroundColor: 'var(--color-border-light)',
  margin: '0',
};

const currentSectionStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-2)',
};

const sectionLabelStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'var(--color-text-secondary)',
};

const getStatusLabel = (status: string, isRecording: boolean): string => {
  if (!isRecording) return 'Inactive';
  switch (status) {
    case 'listening':
      return 'Listening';
    case 'processing':
      return 'Processing';
    case 'error':
      return 'Error';
    default:
      return 'Ready';
  }
};

export const TranscriptionPanel = ({
  currentText,
  isPartial,
  history,
  status,
  isRecording,
}: TranscriptionPanelProps): JSX.Element => {
  const isActive = isRecording && status === 'listening';
  const statusLabel = getStatusLabel(status, isRecording);

  return (
    <div style={panelStyles}>
      <div style={headerStyles}>
        <h2 style={titleStyles}>Live Transcription</h2>
        <div style={statusContainerStyles}>
          <div style={statusDotStyles(isActive)} />
          <span style={statusTextStyles}>{statusLabel}</span>
        </div>
      </div>

      <div style={dividerStyles} />

      <div style={currentSectionStyles}>
        <span style={sectionLabelStyles}>Current</span>
        <TranscriptionText
          text={currentText}
          isPartial={isPartial}
          status={isRecording ? status : 'idle'}
        />
      </div>

      <div style={dividerStyles} />

      <TranscriptionHistory history={history} maxHeight="250px" />
    </div>
  );
};