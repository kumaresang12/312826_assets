interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  style?: React.CSSProperties;
}

export default function Badge({ children, variant = 'default', style }: BadgeProps) {
  return <span className={`badge badge-${variant}`} style={style}>{children}</span>;
}
