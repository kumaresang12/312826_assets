interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

export function Spinner({ size = 'md' }: SpinnerProps) {
  const sizeMap = {
    sm: 16,
    md: 24,
    lg: 32,
  };
  
  return (
    <div className="spinner" style={{ width: sizeMap[size], height: sizeMap[size] }} />
  );
}

interface LoadingProps {
  text?: string;
}

export function Loading({ text = 'Loading...' }: LoadingProps) {
  return (
    <div className="loading-container">
      <Spinner size="lg" />
      <span className="loading-text">{text}</span>
    </div>
  );
}
