interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

export default function Spinner({ size = 'md' }: SpinnerProps) {
  const sizeClass = size === 'lg' ? 'spinner-lg' : '';
  return <div className={`spinner ${sizeClass}`}></div>;
}
