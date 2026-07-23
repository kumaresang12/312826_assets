import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon || <Inbox size={48} />}</div>
      <h3>{title}</h3>
      {description && <p className="text-muted">{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
