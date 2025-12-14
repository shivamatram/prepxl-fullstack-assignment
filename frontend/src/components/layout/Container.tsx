import { ReactNode, CSSProperties } from 'react';

interface ContainerProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: keyof JSX.IntrinsicElements;
}

const containerStyles: CSSProperties = {
  width: '100%',
  maxWidth: 'var(--container-max-width)',
  marginLeft: 'auto',
  marginRight: 'auto',
  paddingLeft: 'var(--spacing-6)',
  paddingRight: 'var(--spacing-6)',
};

export const Container = ({
  children,
  className,
  style,
  as: Component = 'div',
}: ContainerProps): JSX.Element => {
  return (
    <Component
      className={className}
      style={{ ...containerStyles, ...style }}
    >
      {children}
    </Component>
  );
};
