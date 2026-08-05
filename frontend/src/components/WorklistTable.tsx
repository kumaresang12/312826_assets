import { useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from 'lucide-react';
import type { WorklistItem, Pagination, ActionType, TaskStatus } from '../types';

interface WorklistTableProps {
  items: WorklistItem[];
  pagination: Pagination;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onAction: (taskId: string, action: ActionType) => void;
  onSort: (field: string) => void;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  isLoading: boolean;
}

const statusLabels: Record<TaskStatus, string> = {
  PENDING: 'Input Required',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  ON_HOLD: 'On Hold',
};

const statusClasses: Record<TaskStatus, string> = {
  PENDING: 'pending',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  ON_HOLD: 'pending',
};

const actionLabels: Record<ActionType, string> = {
  MARK_COMPLETE: 'Mark as Completed',
  APPROVE: 'Approve',
  REJECT: 'Reject',
  REQUEST_INFO: 'Request Info',
};

const actionClasses: Record<ActionType, string> = {
  MARK_COMPLETE: 'primary',
  APPROVE: 'success',
  REJECT: 'danger',
  REQUEST_INFO: 'secondary',
};

export default function WorklistTable({
  items,
  pagination,
  onPageChange,
  onPageSizeChange,
  onAction,
  onSort,
  sortBy,
  sortOrder,
  isLoading,
}: WorklistTableProps) {
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const handleAction = async (taskId: string, action: ActionType) => {
    setActionInProgress(taskId);
    await onAction(taskId, action);
    setActionInProgress(null);
  };

  const renderSortIcon = (field: string) => {
    const Icon = sortOrder === 'asc' ? ChevronUp : ChevronDown;
    return (
      <Icon
        className={`sort-icon ${sortBy === field ? 'active' : ''}`}
        size={14}
      />
    );
  };

  const startItem = (pagination.current_page - 1) * pagination.page_size + 1;
  const endItem = Math.min(
    pagination.current_page * pagination.page_size,
    pagination.total_items
  );

  const pageNumbers = [];
  for (let i = 1; i <= pagination.total_pages; i++) {
    pageNumbers.push(i);
  }

  if (isLoading) {
    return (
      <div className="table-container">
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <Inbox className="empty-state-icon" />
          <h3 className="empty-state-title">No tasks found</h3>
          <p className="empty-state-message">
            No tasks match your current search or filter criteria. Try adjusting
            your filters or search terms.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th className="sortable" onClick={() => onSort('client')}>
              <div className="th-content">
                Client
                {renderSortIcon('client')}
              </div>
            </th>
            <th className="sortable" onClick={() => onSort('project')}>
              <div className="th-content">
                Project
                {renderSortIcon('project')}
              </div>
            </th>
            <th>Step</th>
            <th>Task</th>
            <th className="sortable" onClick={() => onSort('status')}>
              <div className="th-content">
                Status
                {renderSortIcon('status')}
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="cell-primary">{item.client.name}</div>
              </td>
              <td>
                <div className="cell-primary">{item.project.name}</div>
              </td>
              <td>
                <div className="cell-primary">{item.step.name}</div>
                <div className="cell-secondary">{item.step.phase}</div>
              </td>
              <td>
                <div className="cell-primary">{item.task.title}</div>
              </td>
              <td>
                {item.status === 'COMPLETED' ? (
                  <span className={`status-badge ${statusClasses[item.status]}`}>
                    {statusLabels[item.status]}
                  </span>
                ) : item.actions.length > 0 ? (
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    {item.actions.slice(0, 2).map((action) => (
                      <button
                        key={action}
                        className={`action-button ${actionClasses[action]}`}
                        onClick={() => handleAction(item.id, action)}
                        disabled={actionInProgress === item.id}
                      >
                        {actionInProgress === item.id
                          ? 'Processing...'
                          : actionLabels[action]}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className={`status-badge ${statusClasses[item.status]}`}>
                    {statusLabels[item.status]}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pagination-container">
        <div className="pagination-info">
          Showing {startItem}–{endItem} of {pagination.total_items} results
        </div>
        <div className="pagination-controls">
          <select
            className="page-size-select"
            value={pagination.page_size}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            <option value={10}>10 per page</option>
            <option value={25}>25 per page</option>
            <option value={50}>50 per page</option>
          </select>
          <div className="pagination-buttons">
            <button
              className="page-button"
              onClick={() => onPageChange(pagination.current_page - 1)}
              disabled={pagination.current_page <= 1}
            >
              <ChevronLeft size={16} />
            </button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                className={`page-button ${
                  num === pagination.current_page ? 'active' : ''
                }`}
                onClick={() => onPageChange(num)}
              >
                {num}
              </button>
            ))}
            <button
              className="page-button"
              onClick={() => onPageChange(pagination.current_page + 1)}
              disabled={pagination.current_page >= pagination.total_pages}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
