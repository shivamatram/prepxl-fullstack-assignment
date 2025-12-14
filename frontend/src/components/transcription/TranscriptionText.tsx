'use client';

import { CSSProperties, useMemo } from 'react';
import type { TranscriptionTextProps } from '@/types/transcription.types';

const containerStyles: CSSProperties = {
  minHeight: '80px',
  padding: 'var(--spacing-4)',
  backgroundColor: 'var(--color-background-primary)',
  borderRadius: 'var(--border-radius-lg)',
  border: '1px solid var(--color-border-light)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const textStyles: CSSProperties = {
  fontSize: 'var(--font-size-lg)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'var(--color-text-primary)',
  lineHeight: '1.6',
  textAlign: 'center',
  wordBreak: 'break-word',
};

const partialTextStyles: CSSProperties = {
  ...textStyles,
  color: 'var(--color-primary)',
  fontStyle: 'italic',
};

const placeholderStyles: CSSProperties = {
  fontSize: 'var(--font-size-base)',
  color: 'var(--color-text-muted)',
  fontStyle: 'italic',
};

const listeningIndicatorStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
};

const dotContainerStyles: CSSProperties = {
  display: 'flex',
  gap: '4px',
};

const dotBaseStyles: CSSProperties = {
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: 'var(--color-primary)',
};

const getPlaceholderText = (status: string): string => {
  switch (status) {
    case 'listening':
      return 'Listening...';
    case 'processing':
      return 'Processing...';
    case 'error':
      return 'Error occurred';
    default:
      return 'Waiting for audio...';
  }
};

export const TranscriptionText = ({
  text,
  isPartial,
  status,
}: TranscriptionTextProps): JSX.Element => {
  console.log('[TranscriptionText] Rendering with text:', text, 'isPartial:', isPartial, 'status:', status);
  const displayText = text.trim();
  const hasText = displayText.length > 0;

  const animationStyles = useMemo(() => `
    @keyframes bounce {
      0%, 80%, 100% { transform: translateY(0); }
      40% { transform: translateY(-6px); }
    }
  `, []);

  const renderListeningIndicator = () => (
    <div style={listeningIndicatorStyles}>
      <span style={placeholderStyles}>{getPlaceholderText(status)}</span>
      {status === 'listening' && (
        <div style={dotContainerStyles}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                ...dotBaseStyles,
                animation: 'bounce 1.4s ease-in-out infinite',
                animationDelay: `${i * 0.16}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div style={containerStyles}>
      <style>{animationStyles}</style>
      {hasText ? (
        <p style={isPartial ? partialTextStyles : textStyles}>
          {displayText}
          {isPartial && <span style={{ opacity: 0.5 }}>▌</span>}
        </p>
      ) : (
        renderListeningIndicator()
      )}
    </div>
  );
};