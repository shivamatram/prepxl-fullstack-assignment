import { ReactNode } from 'react';
import { Container } from '@/components/layout';

interface StreamingLayoutProps {
  children: ReactNode;
}

const layoutStyles: React.CSSProperties = {
  padding: 'var(--spacing-8) 0',
  flex: 1,
};

export default function StreamingLayout({ children }: StreamingLayoutProps): JSX.Element {
  return (
    <div style={layoutStyles}>
      <Container>{children}</Container>
    </div>
  );
}
