import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

interface AlertProps {
  children: React.ReactNode;
  variant?: 'info' | 'success' | 'warning' | 'error';
  style?: React.CSSProperties;
}

export default function Alert({ children, variant = 'info', style }: AlertProps) {
  const icons = {
    info: <Info className="alert-icon" />,
    success: <CheckCircle className="alert-icon" />,
    warning: <AlertTriangle className="alert-icon" />,
    error: <AlertCircle className="alert-icon" />,
  };

  return (
    <div className={`alert alert-${variant}`} style={style}>
      {icons[variant]}
      <div>{children}</div>
    </div>
  );
}
