import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, update_task_status } from '../api-client';
import type {
  WorklistResponse,
  WorklistParams,
  FilterOptionsResponse,
  WorklistTask,
  TaskStatus
} from '../types';

interface FlatTask {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  can_mark_completed: boolean;
}

const WorklistPage: React.FC = () => {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [filters, setFilters] = useState<WorklistParams>({ page: 1, page_size: 10 });
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [pendingFilters, setPendingFilters] = useState<{
    client_id: string[];
    project_id: string[];
    step_id: string[];
    status: string[];
  }>({ client_id: [], project_id: [], step_id: [], status: [] });
  const [viewMode, setViewMode] = useState<'hierarchy' | 'flat'>('flat');
  const [currentPage, setCurrentPage] = useState(1);

  const loadData = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist(params);
      setData(response);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filters();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
    loadFilterOptions();
  }, [loadData, loadFilterOptions, filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTaskId(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      setToast('Task marked as completed');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setFilters((prev) => ({ ...prev, page_size: newSize, page: 1 }));
  };

  const togglePendingFilter = (type: 'client_id' | 'project_id' | 'step_id' | 'status', value: string) => {
    setPendingFilters((prev) => {
      const arr = prev[type];
      if (arr.includes(value)) {
        return { ...prev, [type]: arr.filter((v) => v !== value) };
      }
      return { ...prev, [type]: [...arr, value] };
    });
  };

  const toggleAllFilter = (type: 'client_id' | 'project_id' | 'step_id' | 'status') => {
    setPendingFilters((prev) => {
      if (prev[type].length === 0) {
        return prev;
      }
      return { ...prev, [type]: [] };
    });
  };

  const clearAllFilters = () => {
    setPendingFilters({ client_id: [], project_id: [], step_id: [], status: [] });
  };

  const applyFilters = () => {
    const newFilters: WorklistParams = { ...filters, page: 1 };
    if (pendingFilters.client_id.length) newFilters.client_id = pendingFilters.client_id.join(',');
    if (pendingFilters.project_id.length) newFilters.project_id = pendingFilters.project_id.join(',');
    if (pendingFilters.step_id.length) newFilters.step_id = pendingFilters.step_id.join(',');
    if (pendingFilters.status.length) newFilters.status = pendingFilters.status.join(',');
    setFilters(newFilters);
    setIsFilterOpen(false);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Completed': return 'completed';
      case 'Input Required': return 'input-required';
      case 'Approval': return 'approval';
      default: return '';
    }
  };

  const totalSelectedFilters =
    pendingFilters.client_id.length +
    pendingFilters.project_id.length +
    pendingFilters.step_id.length +
    pendingFilters.status.length;

  const getFlatTasks = (): FlatTask[] => {
    if (!data) return [];
    const tasks: FlatTask[] = [];
    data.clients.forEach((client) => {
      client.projects.forEach((project) => {
        project.tasks.forEach((task) => {
          tasks.push({
            id: task.id,
            client_name: client.name,
            project_name: project.name,
            step_name: task.step_name,
            task_name: task.name,
            status: task.status,
            can_mark_completed: task.can_mark_completed
          });
        });
      });
    });
    return tasks;
  };

  const flatTasks = getFlatTasks();
  const totalPages = data ? data.pagination.total_pages : 1;

  const renderFlatTableRow = (task: FlatTask) => (
    <div key={task.id} className="flat-table-row">
      <div className="flat-table-cell client">
        <span className="flat-cell-text-bold">{task.client_name}</span>
      </div>
      <div className="flat-table-cell project">
        <span className="flat-cell-text">{task.project_name}</span>
      </div>
      <div className="flat-table-cell step">
        <span className="flat-cell-text">{task.step_name}</span>
      </div>
      <div className="flat-table-cell task">
        <span className="flat-cell-text">{task.task_name}</span>
      </div>
      <div className="flat-table-cell status">
        {task.status === 'Completed' ? (
          <span className="status-badge completed">
            <span className="status-badge-text">Completed</span>
          </span>
        ) : (
          <button
            className="btn-mark-completed"
            onClick={() => handleMarkCompleted(task.id)}
            disabled={!task.can_mark_completed || updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="flat-table-cell action">
        <button className="action-btn-gradient" style={{ opacity: 0 }}>
          <img src={`${BASE}/icons/svg-82.svg`} alt="" style={{ width: 16, height: 16 }} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="main-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>

        <div className="search-filter-bar">
          <div className="search-input-wrapper">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="7" cy="7" r="5" stroke="#75787A" strokeWidth="1.5" />
              <path d="M11 11L14 14" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button
            className={`filter-btn ${isFilterOpen ? 'active' : ''}`}
            onClick={() => setIsFilterOpen(!isFilterOpen)}
          >
            <img src={`${BASE}/icons/svg-82.svg`} alt="Filter" className="filter-btn-icon" />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'hierarchy' ? 'active' : ''}`}
              onClick={() => setViewMode('hierarchy')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M2 4H14M2 8H14M2 12H14" stroke={viewMode === 'hierarchy' ? '#1B203C' : '#75787A'} strokeWidth="1.5" />
              </svg>
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
              onClick={() => setViewMode('flat')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="1" width="4" height="4" rx="1" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1.5" />
                <rect x="1" y="11" width="4" height="4" rx="1" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1.5" />
                <rect x="11" y="1" width="4" height="4" rx="1" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1.5" />
                <path d="M3 8H8M8 5V8M8 8V11" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        </div>

        <div className="worklist-container flat-view">
          <div className="flat-table-header">
            <div className="flat-header-cell client">
              <span className="header-text">Client</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5L6 2L9 5" stroke="#75787A" strokeWidth="1.5" />
                <path d="M6 2V10" stroke="#75787A" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flat-header-cell project">
              <span className="header-text">Project</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5L6 2L9 5" stroke="#75787A" strokeWidth="1.5" />
                <path d="M6 2V10" stroke="#75787A" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flat-header-cell step">
              <span className="header-text">Step</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5L6 2L9 5" stroke="#75787A" strokeWidth="1.5" />
                <path d="M6 2V10" stroke="#75787A" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flat-header-cell task">
              <span className="header-text">Task</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 5L6 2L9 5" stroke="#75787A" strokeWidth="1.5" />
                <path d="M6 2V10" stroke="#75787A" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flat-header-cell status">
              <span className="header-text">Status</span>
            </div>
            <div className="flat-header-cell action" />
          </div>

          {loading && (
            <div className="loading-spinner">
              <div className="spinner" />
            </div>
          )}
          {error && <div className="error-message">{error}</div>}
          {!loading && !error && flatTasks.length === 0 && (
            <div className="empty-state">No tasks found.</div>
          )}
          {!loading && !error && flatTasks.map(renderFlatTableRow)}
        </div>

        {data && (
          <div className="pagination-bar-flat">
            <div className="pagination-left">
              <span className="pagination-info">
                Showing 1–{Math.min(filters.page_size || 10, data.total_tasks)} of {data.total_tasks} results
              </span>
              <div className="pagination-controls">
                <span className="pagination-label">Results per page</span>
                <select
                  className="pagination-select"
                  value={filters.page_size}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-right">
              <button
                className="pagination-nav-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 4L6 8L10 12" stroke="#75787A" strokeWidth="1.5" />
                </svg>
              </button>
              <button
                className={`pagination-page-btn ${currentPage === 1 ? 'active' : ''}`}
                onClick={() => setCurrentPage(1)}
              >
                1
              </button>
              {totalPages > 1 && (
                <button
                  className={`pagination-page-btn ${currentPage === 2 ? 'active' : ''}`}
                  onClick={() => setCurrentPage(2)}
                >
                  2
                </button>
              )}
              <button
                className="pagination-nav-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M6 4L10 8L6 12" stroke="#75787A" strokeWidth="1.5" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>

      {isFilterOpen && (
        <div className="filter-dropdown">
          <div className="filter-dropdown-header">
            <span className="filter-dropdown-title">Filters</span>
          </div>
          <div className="filter-dropdown-content">
            <div className="filter-column">
              <span className="filter-column-title">CLIENT</span>
              <label className="filter-option">
                <input
                  type="checkbox"
                  className="filter-checkbox"
                  checked={pendingFilters.client_id.length === 0}
                  onChange={() => toggleAllFilter('client_id')}
                />
                <span className="filter-option-label">All</span>
              </label>
              {filterOptions?.clients.map((client) => (
                <label key={client.id} className="filter-option">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={pendingFilters.client_id.includes(client.id)}
                    onChange={() => togglePendingFilter('client_id', client.id)}
                  />
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
            <div className="filter-column">
              <span className="filter-column-title">PROJECT</span>
              <label className="filter-option">
                <input
                  type="checkbox"
                  className="filter-checkbox"
                  checked={pendingFilters.project_id.length === 0}
                  onChange={() => toggleAllFilter('project_id')}
                />
                <span className="filter-option-label">All</span>
              </label>
              {filterOptions?.projects.map((project) => (
                <label key={project.id} className="filter-option">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={pendingFilters.project_id.includes(project.id)}
                    onChange={() => togglePendingFilter('project_id', project.id)}
                  />
                  <span className="filter-option-label">{project.name}</span>
                </label>
              ))}
            </div>
            <div className="filter-column">
              <span className="filter-column-title">TASK</span>
              <label className="filter-option">
                <input
                  type="checkbox"
                  className="filter-checkbox"
                  checked={pendingFilters.status.length === 0}
                  onChange={() => toggleAllFilter('status')}
                />
                <span className="filter-option-label">All</span>
              </label>
              {filterOptions?.statuses.map((status) => (
                <label key={status} className="filter-option">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={pendingFilters.status.includes(status)}
                    onChange={() => togglePendingFilter('status', status)}
                  />
                  <span className="filter-option-label">{status}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-dropdown-footer">
            <button className="filter-clear-btn" onClick={clearAllFilters}>
              Clear All
            </button>
            <button className="filter-apply-btn" onClick={applyFilters}>
              Apply{totalSelectedFilters > 0 ? `(${totalSelectedFilters})` : ''}
            </button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
};

export default WorklistPage;