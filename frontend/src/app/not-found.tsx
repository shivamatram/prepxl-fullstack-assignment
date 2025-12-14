import { CSSProperties } from 'react';
import Link from 'next/link';
import { Container } from '@/components/layout';

const notFoundContainerStyles: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '60vh',
  textAlign: 'center',
  padding: 'var(--spacing-8) 0',
};

const codeStyles: CSSProperties = {
  fontSize: 'var(--font-size-5xl)',
  fontWeight: 'var(--font-weight-bold)',
  color: 'var(--color-primary)',
  marginBottom: 'var(--spacing-4)',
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

const linkStyles: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
  padding: 'var(--spacing-3) var(--spacing-6)',
  fontSize: 'var(--font-size-base)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'white',
  backgroundColor: 'var(--color-primary)',
  borderRadius: 'var(--border-radius-lg)',
  transition: 'background-color var(--transition-fast)',
};

export default function NotFound(): JSX.Element {
  return (
    <Container>
      <div style={notFoundContainerStyles}>
        <div style={codeStyles}>404</div>
        <h1 style={titleStyles}>Page Not Found</h1>
        <p style={messageStyles}>
          The page you are looking for does not exist or has been moved.
        </p>
        <Link href="/" style={linkStyles}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to Home
        </Link>
      </div>
    </Container>
  );
}
