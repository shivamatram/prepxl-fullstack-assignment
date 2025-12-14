import { CSSProperties } from 'react';
import { Container } from './Container';

const footerStyles: CSSProperties = {
  borderTop: '1px solid var(--color-border)',
  backgroundColor: 'var(--color-background-secondary)',
  padding: 'var(--spacing-8) 0',
  marginTop: 'auto',
};

const footerContentStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 'var(--spacing-4)',
};

const footerTextStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-text-muted)',
};

const footerLinksStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-6)',
};

const footerLinkStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--color-text-secondary)',
  transition: 'color var(--transition-fast)',
};

export const Footer = (): JSX.Element => {
  const currentYear = new Date().getFullYear();

  return (
    <footer style={footerStyles}>
      <Container style={footerContentStyles}>
        <div style={footerLinksStyles}>
          <span style={footerLinkStyles}>Live Audio Streaming</span>
          <span style={{ color: 'var(--color-border)' }}>•</span>
          <span style={footerLinkStyles}>Real-Time Transcription</span>
          <span style={{ color: 'var(--color-border)' }}>•</span>
          <span style={footerLinkStyles}>Powered by Gemini AI</span>
        </div>
        <p style={footerTextStyles}>
          © {currentYear} PrepXL Audio Streaming. All rights reserved.
        </p>
      </Container>
    </footer>
  );
};
