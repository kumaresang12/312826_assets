import React from 'react';
import { Calendar, FileText } from 'lucide-react';
import type { Leave, Student } from '../../types';
import { Card, CardContent } from '../common/Card';
import { LeaveStatusBadge } from '../common/Badge';
import { formatDate, getLeaveTypeLabel } from '../../utils';

interface LeaveCardProps {
  leave: Leave;
  student?: Student;
  onClick?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  showActions?: boolean;
}

export function LeaveCard({
  leave,
  student,
  onClick,
  onApprove,
  onReject,
  showActions = false,
}: LeaveCardProps) {
  return (
    <Card className={`leave-card ${onClick ? 'leave-card--clickable' : ''}`}>
      <CardContent>
        <div className="leave-card__content" onClick={onClick}>
          <div className="leave-card__header">
            <div className="leave-card__info">
              {student && (
                <h3 className="leave-card__student">
                  {student.first_name} {student.last_name}
                </h3>
              )}
              <span className="leave-card__type">
                {getLeaveTypeLabel(leave.leave_type)}
              </span>
            </div>
            <LeaveStatusBadge status={leave.status} />
          </div>

          <div className="leave-card__dates">
            <div className="leave-card__date">
              <Calendar size={14} />
              <span>
                {formatDate(leave.start_date)} - {formatDate(leave.end_date)}
              </span>
            </div>
          </div>

          <div className="leave-card__reason">
            <FileText size={14} />
            <p>{leave.reason}</p>
          </div>

          {leave.reviewer_remarks && (
            <div className="leave-card__remarks">
              <strong>Remarks:</strong> {leave.reviewer_remarks}
            </div>
          )}

          {showActions && leave.status === 'pending' && (
            <div className="leave-card__actions">
              <button
                type="button"
                className="leave-card__action leave-card__action--approve"
                onClick={(e) => {
                  e.stopPropagation();
                  onApprove?.();
                }}
              >
                Approve
              </button>
              <button
                type="button"
                className="leave-card__action leave-card__action--reject"
                onClick={(e) => {
                  e.stopPropagation();
                  onReject?.();
                }}
              >
                Reject
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
