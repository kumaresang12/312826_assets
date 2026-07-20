import { BASE } from '../api-client';
import type { PaginatedTasks, TaskWithDetails, TaskStatus } from '../types';

interface WorklistTableProps {
  data: PaginatedTasks;
  page: number;
  perPage: number;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  onMarkCompleted: (taskId: string) => void;
}

function getStatusClass(status: TaskStatus): string {
  switch (status) {
    case 'Review':
      return 'review';
    case 'Approval':
      return 'approval';
    case 'Input Required':
      return 'input-required';
    case 'Completed':
      return 'completed';
    default:
      return '';
  }
}

export default function WorklistTable({
  data,
  page,
  perPage,
  onPageChange,
  onPerPageChange,
  onMarkCompleted,
}: WorklistTableProps) {
  const startItem = (page - 1) * perPage + 1;
  const endItem = Math.min(page * perPage, data.total);

  return (
    <>
      <div className="data-table">
        <div className="data-table-header">
          <div className="data-table-header-cell">
            Client
            <img src={`${BASE}/icons/svg-3.svg`} alt="" width={12} height={12} />
          </div>
          <div className="data-table-header-cell">
            Project
            <img src={`${BASE}/icons/svg-3.svg`} alt="" width={12} height={12} />
          </div>
          <div className="data-table-header-cell">
            Step
            <img src={`${BASE}/icons/svg-3.svg`} alt="" width={12} height={12} />
          </div>
          <div className="data-table-header-cell">
            Task
            <img src={`${BASE}/icons/svg-3.svg`} alt="" width={12} height={12} />
          </div>
          <div className="data-table-header-cell">Status</div>
          <div className="data-table-header-cell" />
        </div>

        {data.items.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found</p>
          </div>
        ) : (
          data.items.map((task: TaskWithDetails) => (
            <div key={task.id} className="data-table-row">
              <div className="data-table-cell client">{task.client_name}</div>
              <div className="data-table-cell">{task.project_name}</div>
              <div className="data-table-cell">{task.step}</div>
              <div className="data-table-cell">
                <div className="task-status">
                  <span className={`task-status-dot ${getStatusClass(task.status)}`} />
                  <span className="task-status-text">{task.task_name}</span>
                </div>
              </div>
              <div className="data-table-cell">
                {task.status === 'Completed' ? (
                  <button className="action-btn completed">
                    Completed
                    <img src={`${BASE}/icons/svg-8.svg`} alt="" width={13} height={13} style={{ marginLeft: 6 }} />
                  </button>
                ) : (
                  <button
                    className="action-btn"
                    onClick={() => onMarkCompleted(task.id)}
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
              <div className="data-table-cell" />
            </div>
          ))
        )}
      </div>

      <div className="pagination">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {data.total} results
          </span>
          <div className="pagination-select">
            <span className="pagination-text">Results per page</span>
            <select
              value={perPage}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            <img src={`${BASE}/icons/svg-19.svg`} alt="Previous" width={16} height={16} />
          </button>

          {Array.from({ length: data.total_pages }, (_, i) => i + 1).map((pageNum) => (
            <button
              key={pageNum}
              className={`pagination-btn ${pageNum === page ? 'active' : ''}`}
              onClick={() => onPageChange(pageNum)}
            >
              {pageNum}
            </button>
          ))}

          <button
            className="pagination-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= data.total_pages}
          >
            <img src={`${BASE}/icons/svg-20.svg`} alt="Next" width={16} height={16} />
          </button>
        </div>
      </div>
    </>
  );
}
