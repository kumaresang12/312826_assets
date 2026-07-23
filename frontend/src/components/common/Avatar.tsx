export default function Avatar({
  name,
  size = 'md',
  src,
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  src?: string | null;
}) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sizeClass = {
    sm: 'avatar-sm',
    md: '',
    lg: 'avatar-lg',
    xl: 'avatar-xl',
  }[size];

  if (src) {
    return (
      <div className={`avatar ${sizeClass}`}>
        <img src={src} alt={name} />
      </div>
    );
  }

  return <div className={`avatar ${sizeClass}`}>{initials}</div>;
}
