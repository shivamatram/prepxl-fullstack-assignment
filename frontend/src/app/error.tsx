'use client';

import { CSSProperties } from 'react';
import { Container } from '@/components/layout';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const errorContainerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '60vh',
  textAlign: 'center',
  padding: 'var(--spacing-8) 0',
};

const errorIconStyles: CSSProperties = {
  width: '64px',
  height: '64px',
  borderRadius: '50%',
  backgroundColor: '#fef2f2',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 'var(--spacing-6)',
  fontSize: '32px',
};

const titleStyles: CSSProperties = {
  fontSize: 'var(--font-size-2xl)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
  marginBottom: 'var(--spacing-2)',
};

const messageStyles: CSSProperties = {
  fontSize: 'var(--font-size-base)',
  color: 'var(--color-text-secondary)',
  marginBottom: 'var(--spacing-6)',
  maxWidth: '400px',
};

const buttonStyles: CSSProperties = {
  padding: 'var(--spacing-3) var(--spacing-6)',
  fontSize: 'var(--font-size-base)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'white',
  backgroundColor: 'var(--color-primary)',
  borderRadius: 'var(--border-radius-lg)',
  border: 'none',
  cursor: 'pointer',
  transition: 'background-color var(--transition-fast)',
};

export default function Error({ reset }: ErrorProps): JSX.Element {
  return (
    <Container>
      <div style={errorContainerStyles}>
        <div style={errorIconStyles}>⚠️</div>
        <h2 style={titleStyles}>Something went wrong</h2>
        <p style={messageStyles}>
          An unexpected error occurred. Please try again or contact support if the problem persists.
        </p>
        <button
          onClick={reset}
          style={buttonStyles}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary)';
          }}
        >
          Try Again
        </button>
      </div>
    </Container>
  );
}
