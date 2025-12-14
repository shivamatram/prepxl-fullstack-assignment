import { CSSProperties } from 'react';
import Link from 'next/link';
import { Container } from '@/components/layout';

const heroSectionStyles: CSSProperties = {
  padding: 'var(--spacing-24) 0',
  textAlign: 'center',
  background: 'linear-gradient(180deg, var(--color-background) 0%, var(--color-background-secondary) 100%)',
};

const heroTitleStyles: CSSProperties = {
  fontSize: 'var(--font-size-5xl)',
  fontWeight: 'var(--font-weight-bold)',
  color: 'var(--color-text-primary)',
  marginBottom: 'var(--spacing-4)',
  lineHeight: 'var(--line-height-tight)',
};

const heroSubtitleStyles: CSSProperties = {
  fontSize: 'var(--font-size-xl)',
  color: 'var(--color-text-secondary)',
  maxWidth: '600px',
  margin: '0 auto var(--spacing-8)',
  lineHeight: 'var(--line-height-relaxed)',
};

const ctaButtonStyles: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'var(--spacing-2)',
  padding: 'var(--spacing-4) var(--spacing-8)',
  fontSize: 'var(--font-size-lg)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'white',
  backgroundColor: 'var(--color-primary)',
  borderRadius: 'var(--border-radius-lg)',
  transition: 'all var(--transition-fast)',
  boxShadow: 'var(--shadow-md)',
};

const featuresSectionStyles: CSSProperties = {
  padding: 'var(--spacing-20) 0',
  backgroundColor: 'var(--color-background)',
};

const featuresTitleStyles: CSSProperties = {
  fontSize: 'var(--font-size-3xl)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
  textAlign: 'center',
  marginBottom: 'var(--spacing-12)',
};

const featuresGridStyles: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: 'var(--spacing-8)',
};

const featureCardStyles: CSSProperties = {
  padding: 'var(--spacing-8)',
  backgroundColor: 'var(--color-background-secondary)',
  borderRadius: 'var(--border-radius-xl)',
  border: '1px solid var(--color-border-light)',
  transition: 'all var(--transition-normal)',
};

const featureIconStyles: CSSProperties = {
  width: '48px',
  height: '48px',
  borderRadius: 'var(--border-radius-lg)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 'var(--spacing-4)',
  fontSize: '24px',
};

const featureTitleStyles: CSSProperties = {
  fontSize: 'var(--font-size-xl)',
  fontWeight: 'var(--font-weight-semibold)',
  color: 'var(--color-text-primary)',
  marginBottom: 'var(--spacing-2)',
};

const featureDescStyles: CSSProperties = {
  fontSize: 'var(--font-size-base)',
  color: 'var(--color-text-secondary)',
  lineHeight: 'var(--line-height-relaxed)',
};

interface Feature {
  icon: string;
  iconBg: string;
  title: string;
  description: string;
}

const features: Feature[] = [
  {
    icon: '🎙️',
    iconBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
    title: 'Live Audio Streaming',
    description: 'Stream audio in real-time with low latency WebSocket connections. Capture microphone input and transmit it seamlessly to the server.',
  },
  {
    icon: '🎨',
    iconBg: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
    title: 'Circular Audio Equalizer',
    description: 'Visualize audio frequencies with a stunning circular equalizer built using Canvas/SVG. Watch your audio come to life in real-time.',
  },
  {
    icon: '📝',
    iconBg: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)',
    title: 'Real-Time Transcription',
    description: 'Convert speech to text instantly using Gemini AI. Get accurate transcriptions as you speak with minimal delay.',
  },
];

export default function HomePage(): JSX.Element {
  return (
    <>
      <section style={heroSectionStyles}>
        <Container>
          <h1 style={heroTitleStyles}>
            Real-Time Audio Streaming
            <br />
            <span style={{ color: 'var(--color-primary)' }}>& Live Transcription</span>
          </h1>
          <p style={heroSubtitleStyles}>
            Experience seamless audio streaming with beautiful visualizations and 
            instant AI-powered transcription. Built with modern web technologies.
          </p>
          <Link href="/streaming" style={ctaButtonStyles}>
            Start Streaming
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
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </Container>
      </section>

      <section style={featuresSectionStyles}>
        <Container>
          <h2 style={featuresTitleStyles}>Powerful Features</h2>
          <div style={featuresGridStyles}>
            {features.map((feature) => (
              <article key={feature.title} style={featureCardStyles}>
                <div style={{ ...featureIconStyles, background: feature.iconBg }}>
                  {feature.icon}
                </div>
                <h3 style={featureTitleStyles}>{feature.title}</h3>
                <p style={featureDescStyles}>{feature.description}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
