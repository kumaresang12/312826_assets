interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingSpinner({ size = 'md' }: LoadingSpinnerProps) {
  const sizeMap = {
    sm: 16,
    md: 24,
    lg: 40,
  };

  return (
    <div
      className="loading-spinner"
      style={{
        width: sizeMap[size],
        height: sizeMap[size],
      }}
    />
  );
}

export function LoadingOverlay() {
  return (
    <div className="loading-overlay">
      <LoadingSpinner size="lg" />
    </div>
  );
}
