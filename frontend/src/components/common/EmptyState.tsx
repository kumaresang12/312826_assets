import React from 'react';
import { FileX, Users, BookOpen, Calendar } from 'lucide-react';

type EmptyStateType = 'generic' | 'students' | 'teachers' | 'attendance' | 'leaves';

interface EmptyStateProps {
  type?: EmptyStateType;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({
  type = 'generic',
  title,
  description,
  action,
}: EmptyStateProps) {
  const getIcon = () => {
    const iconProps = { size: 48, className: 'empty-state__icon' };
    switch (type) {
      case 'students':
        return <Users {...iconProps} />;
      case 'teachers':
        return <Users {...iconProps} />;
      case 'attendance':
        return <Calendar {...iconProps} />;
      case 'leaves':
        return <BookOpen {...iconProps} />;
      default:
        return <FileX {...iconProps} />;
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'students':
        return 'No students found';
      case 'teachers':
        return 'No teachers found';
      case 'attendance':
        return 'No attendance records';
      case 'leaves':
        return 'No leave requests';
      default:
        return 'No data found';
    }
  };

  const getDefaultDescription = () => {
    switch (type) {
      case 'students':
        return 'Start by adding students to the system.';
      case 'teachers':
        return 'Start by adding teachers to the system.';
      case 'attendance':
        return 'No attendance has been marked yet.';
      case 'leaves':
        return 'No leave requests have been submitted.';
      default:
        return 'Try adjusting your filters or search criteria.';
    }
  };

  return (
    <div className="empty-state">
      {getIcon()}
      <h3 className="empty-state__title">{title || getDefaultTitle()}</h3>
      <p className="empty-state__description">
        {description || getDefaultDescription()}
      </p>
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
