import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { Header, Footer } from '@/components/layout';
import './globals.css';

export const metadata: Metadata = {
  title: 'PrepXL - Live Audio Streaming & Transcription',
  description: 'Real-time audio streaming with live transcription powered by Gemini AI. Experience circular audio visualization and instant speech-to-text conversion.',
  keywords: ['audio streaming', 'live transcription', 'speech to text', 'audio visualizer', 'Gemini AI'],
};

interface RootLayoutProps {
  children: ReactNode;
}

const mainStyles: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
};

const contentStyles: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
};

export default function RootLayout({ children }: RootLayoutProps): JSX.Element {
  return (
    <html lang="en">
      <body style={mainStyles}>
        <Header />
        <main style={contentStyles}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
