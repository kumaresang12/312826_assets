/**
 * WorklistTable Component
 * Displays tasks in a table format with status badges and clickable rows
 */

import { Check, AlertCircle, Clock, Loader2 } from 'lucide-react';
import type { TaskWithDetails, TaskStatus } from '../types';

interface WorklistTableProps {
  tasks: TaskWithDetails[];
  onTaskClick?: (task: TaskWithDetails) => void;
  onStatusClick?: (task: TaskWithDetails) => void;
  loading?: boolean;
}

const statusLabels: Record<TaskStatus, string> = {
  completed: 'Completed',
  input_required: 'Input Required',
  pending: 'Mark as Completed',
  in_progress: 'In Progress',
};

const statusIcons: Record<TaskStatus, React.ReactNode> = {
  completed: <Check size={12} />,
  input_required: <AlertCircle size={12} />,
  pending: <Clock size={12} />,
  in_progress: <Loader2 size={12} />,
};

export function WorklistTable({
  tasks,
  onTaskClick,
  onStatusClick,
  loading = false,
}: WorklistTableProps) {
  const handleStatusClick = (
    e: React.MouseEvent,
    task: TaskWithDetails
  ) => {
    e.stopPropagation();
    if (task.status === 'pending' && onStatusClick) {
      onStatusClick(task);
    }
  };

  const formatStep = (task: TaskWithDetails): string => {
    return `${task.step.phase} / ${task.step.stage}`;
  };

  if (loading) {
    return (
      <div className="worklist-table-container">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="worklist-table-container">
        <div className="empty-state">
          <ClipboardListIcon className="empty-state-icon" />
          <h3 className="empty-state-title">No tasks assigned to you</h3>
          <p className="empty-state-text">
            When tasks are assigned to you, they will appear here for easy tracking and management.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-table-container">
      <table className="worklist-table" role="grid">
        <thead>
          <tr>
            <th scope="col">Client</th>
            <th scope="col">Project</th>
            <th scope="col">Step</th>
            <th scope="col">Task</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              onClick={() => onTaskClick?.(task)}
              role="row"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTaskClick?.(task);
                }
              }}
            >
              <td className="cell-client">{task.client.name}</td>
              <td className="cell-project">
                <div className="cell-project-name" title={task.project.name}>
                  {task.project.name}
                </div>
              </td>
              <td className="cell-step">{formatStep(task)}</td>
              <td className="cell-task">{task.task_type}</td>
              <td>
                {task.status === 'pending' ? (
                  <button
                    type="button"
                    className="status-action"
                    onClick={(e) => handleStatusClick(e, task)}
                    aria-label={`Mark task ${task.task_type} as completed`}
                  >
                    {statusIcons[task.status]}
                    <span>{statusLabels[task.status]}</span>
                  </button>
                ) : (
                  <span className={`status-badge ${task.status}`}>
                    {statusIcons[task.status]}
                    <span>{statusLabels[task.status]}</span>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Simple icon component for empty state
function ClipboardListIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  );
}
