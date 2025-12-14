'use client';

import { CSSProperties, useRef, useEffect } from 'react';
import type { TranscriptionHistoryProps, TranscriptionEntry } from '@/types/transcription.types';

const containerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-2)',
};

const headerStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 'var(--spacing-2)',
};

const titleStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-secondary)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const countStyles: CSSProperties = {
  fontSize: 'var(--font-size-xs)',
  color: 'var(--color-text-muted)',
  backgroundColor: 'var(--color-background-tertiary)',
  padding: '2px 8px',
  borderRadius: 'var(--border-radius-full)',
};

const listContainerStyles = (maxHeight: string): CSSProperties => ({
  maxHeight,
  overflowY: 'auto',
  padding: 'var(--spacing-2)',
  backgroundColor: 'var(--color-background-primary)',
  borderRadius: 'var(--border-radius-lg)',
  border: '1px solid var(--color-border-light)',
});

const entryStyles: CSSProperties = {
  padding: 'var(--spacing-3)',
  backgroundColor: 'var(--color-background-secondary)',
  borderRadius: 'var(--border-radius-md)',
  marginBottom: 'var(--spacing-2)',
};

const entryTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-text-primary)',
  lineHeight: '1.5',
  marginBottom: 'var(--spacing-1)',
};

const entryMetaStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  fontSize: 'var(--font-size-xs)',
  color: 'var(--color-text-muted)',
};

const confidenceBadgeStyles = (confidence: number): CSSProperties => ({
  padding: '1px 6px',
  borderRadius: 'var(--border-radius-sm)',
  fontSize: 'var(--font-size-xs)',
  backgroundColor: confidence > 0.8 
    ? 'var(--color-success-light)' 
    : confidence > 0.6 
      ? 'var(--color-warning-light)' 
      : 'var(--color-error-light)',
  color: confidence > 0.8 
    ? 'var(--color-success)' 
    : confidence > 0.6 
      ? 'var(--color-warning)' 
      : 'var(--color-error)',
});

const emptyStateStyles: CSSProperties = {
  padding: 'var(--spacing-6)',
  textAlign: 'center',
  color: 'var(--color-text-muted)',
  fontSize: 'var(--font-size-sm)',
  fontStyle: 'italic',
};

const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit',
  });
};

const TranscriptionEntryItem = ({ entry }: { entry: TranscriptionEntry }): JSX.Element => (
  <div style={entryStyles}>
    <p style={entryTextStyles}>{entry.text}</p>
    <div style={entryMetaStyles}>
      <span>{formatTime(entry.timestamp)}</span>
      {entry.confidence !== undefined && (
        <span style={confidenceBadgeStyles(entry.confidence)}>
          {Math.round(entry.confidence * 100)}%
        </span>
      )}
    </div>
  </div>
);

export const TranscriptionHistory = ({
  history,
  maxHeight = '300px',
}: TranscriptionHistoryProps): JSX.Element => {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [history]);

  return (
    <div style={containerStyles}>
      <div style={headerStyles}>
        <span style={titleStyles}>Transcription History</span>
        {history.length > 0 && (
          <span style={countStyles}>{history.length}</span>
        )}
      </div>
      
      <div ref={listRef} style={listContainerStyles(maxHeight)}>
        {history.length === 0 ? (
          <div style={emptyStateStyles}>
            No transcriptions yet. Start recording to see results.
          </div>
        ) : (
          history.map((entry) => (
            <TranscriptionEntryItem key={entry.id} entry={entry} />
          ))
        )}
      </div>
    </div>
  );
};