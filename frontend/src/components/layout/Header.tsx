'use client';

import { CSSProperties } from 'react';
import Link from 'next/link';
import { Container } from './Container';

const headerStyles: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 100,
  height: 'var(--header-height)',
  backgroundColor: 'var(--color-background)',
  borderBottom: '1px solid var(--color-border)',
  backdropFilter: 'blur(8px)',
};

const headerContentStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: '100%',
};

const logoStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-2)',
  fontSize: 'var(--font-size-xl)',
  fontWeight: 'var(--font-weight-bold)',
  color: 'var(--color-text-primary)',
};

const logoIconStyles: CSSProperties = {
  width: '32px',
  height: '32px',
  borderRadius: 'var(--border-radius-lg)',
  background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-bold)',
};

const navStyles: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-8)',
};

const navLinkStyles: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  fontWeight: 'var(--font-weight-medium)',
  color: 'var(--color-text-secondary)',
  transition: 'color var(--transition-fast)',
};

export const Header = (): JSX.Element => {
  return (
    <header style={headerStyles}>
      <Container style={headerContentStyles}>
        <Link href="/" style={logoStyles}>
          <span style={logoIconStyles}>P</span>
          <span>PrepXL</span>
        </Link>
        <nav style={navStyles}>
          <Link
            href="/"
            style={navLinkStyles}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--color-primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--color-text-secondary)';
            }}
          >
            Home
          </Link>
          <Link
            href="/streaming"
            style={navLinkStyles}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = 'var(--color-primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'var(--color-text-secondary)';
            }}
          >
            Streaming
          </Link>
        </nav>
      </Container>
    </header>
  );
};
