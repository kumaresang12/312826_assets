export default function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = {
    sm: 'loading-spinner-sm',
    md: '',
    lg: 'loading-spinner-lg',
  }[size];

  return <div className={`loading-spinner ${sizeClass}`} />;
}
