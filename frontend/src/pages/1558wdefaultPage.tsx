import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, update_task_status, export_tasks } from '../api-client';
import type { TaskResponse, TaskListParams, TaskStatus } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10 });
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field as TaskListParams['sort_by'],
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTaskId(taskId);
    try {
      const updated = await update_task_status(taskId, { status: 'Completed' });
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await export_tasks({ format: 'csv', search: filters.search, status: filters.status });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tasks-export.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (newSize: number) => {
    setFilters(prev => ({ ...prev, page_size: newSize, page: 1 }));
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      case 'Completed': return 'completed';
      default: return '';
    }
  };

  const renderSortIcon = (field: string) => {
    return (
      <img src={`${BASE}/icons/svg-3.svg`} alt="sort" className="sort-icon" />
    );
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={() => {}}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>
            <img src={`${BASE}/icons/svg-1.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>
            <img src={`${BASE}/icons/svg-2.svg`} alt="grid view" />
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="task-table-wrapper">
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <table className="task-table">
            <thead>
              <tr>
                <th className="col-client sortable" onClick={() => handleSort('client_name')}>
                  <div className="th-content">
                    <span>Client</span>
                    {renderSortIcon('client_name')}
                  </div>
                </th>
                <th className="col-project sortable" onClick={() => handleSort('project_name')}>
                  <div className="th-content">
                    <span>Project</span>
                    {renderSortIcon('project_name')}
                  </div>
                </th>
                <th className="col-step sortable" onClick={() => handleSort('step_name')}>
                  <div className="th-content">
                    <span>Step</span>
                    {renderSortIcon('step_name')}
                  </div>
                </th>
                <th className="col-task sortable" onClick={() => handleSort('task_name')}>
                  <div className="th-content">
                    <span>Task</span>
                    {renderSortIcon('task_name')}
                  </div>
                </th>
                <th className="col-status">Status</th>
                <th className="col-actions"></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id}>
                  <td className="col-client">
                    <span className="client-name">{task.client_name || '-'}</span>
                  </td>
                  <td className="col-project">{task.project_name || '-'}</td>
                  <td className="col-step">{task.step_name || '-'}</td>
                  <td className="col-task">
                    <div className="status-cell">
                      <span className={`status-dot ${getStatusClass(task.status)}`} />
                      <span className="status-text">{task.status}</span>
                    </div>
                  </td>
                  <td className="col-status"></td>
                  <td className="col-actions">
                    <div className="action-cell">
                      {task.status === 'Completed' ? (
                        <div className="completed-badge">
                          <span className="completed-badge-text">Completed</span>
                          <img src={`${BASE}/icons/svg-8.svg`} alt="check" className="completed-badge-icon" />
                        </div>
                      ) : (
                        <button
                          className="mark-complete-btn"
                          onClick={() => handleMarkCompleted(task.id)}
                          disabled={updatingTaskId === task.id}
                        >
                          {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Results per page</span>
            <div className="page-size-select">
              <select value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="page-size-chevron" />
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            <img src={`${BASE}/icons/svg-19.svg`} alt="previous" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(pageNum => (
            <button
              key={pageNum}
              className={`pagination-btn ${pagination.page === pageNum ? 'active' : ''}`}
              onClick={() => handlePageChange(pageNum)}
            >
              <span>{pageNum}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
          </button>
        </div>
      </div>
    </div>
  );
}