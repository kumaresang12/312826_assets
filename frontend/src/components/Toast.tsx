import { CheckCircle, XCircle } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  // Auto-close after 3 seconds
  setTimeout(onClose, 3000);

  const Icon = type === 'success' ? CheckCircle : XCircle;

  return (
    <div className="toast-container">
      <div className={`toast ${type}`}>
        <Icon className="toast-icon" />
        <span>{message}</span>
      </div>
    </div>
  );
}
