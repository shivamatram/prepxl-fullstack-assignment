import { CSSProperties } from 'react';

const loadingContainerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '60vh',
  gap: 'var(--spacing-4)',
};

const spinnerStyles: CSSProperties = {
  width: '40px',
  height: '40px',
  border: '3px solid var(--color-border)',
  borderTopColor: 'var(--color-primary)',
  borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
};

const textStyles: CSSProperties = {
  fontSize: 'var(--font-size-base)',
  color: 'var(--color-text-secondary)',
};

export default function Loading(): JSX.Element {
  return (
    <div style={loadingContainerStyles}>
      <style>
        {`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}
      </style>
      <div style={spinnerStyles} />
      <p style={textStyles}>Loading...</p>
    </div>
  );
}
