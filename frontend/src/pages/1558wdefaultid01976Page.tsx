import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, update_task_status } from '../api-client';
import type {
  WorklistResponse,
  WorklistParams,
  FilterOptionsResponse,
  WorklistClient,
  WorklistProject,
  WorklistTask,
  TaskStatus
} from '../types';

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
  const [viewMode, setViewMode] = useState<'list' | 'table'>('table');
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

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setFilters((prev) => ({ ...prev, page }));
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
      if (prev[type].length === 0) return prev;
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

  const getStatusIndicatorClass = (status: TaskStatus): string => {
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

  const getAllTasks = (): { client: WorklistClient; project: WorklistProject; task: WorklistTask }[] => {
    const tasks: { client: WorklistClient; project: WorklistProject; task: WorklistTask }[] = [];
    if (data) {
      data.clients.forEach(client => {
        client.projects.forEach(project => {
          project.tasks.forEach(task => {
            tasks.push({ client, project, task });
          });
        });
      });
    }
    return tasks;
  };

  const renderTableRow = (item: { client: WorklistClient; project: WorklistProject; task: WorklistTask }, index: number) => {
    const { client, project, task } = item;
    return (
      <div key={`${task.id}-${index}`} className="flat-table-row">
        <div className="flat-table-cell client-col">
          <span className="cell-text-bold">{client.name}</span>
        </div>
        <div className="flat-table-cell project-col">
          <span className="cell-text-muted">{project.name}</span>
        </div>
        <div className="flat-table-cell step-col">
          <span className="cell-text-muted">{task.step_name}</span>
        </div>
        <div className="flat-table-cell task-col">
          <span className="cell-text-muted">{task.name}</span>
        </div>
        <div className="flat-table-cell status-col">
          {task.status === 'Completed' ? (
            <span className="status-badge-completed">
              <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13 }} />
              Completed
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
        <div className="flat-table-cell action-col">
          <button className="action-btn-gradient" style={{ opacity: 0 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8H13M8 3V13" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>
    );
  };

  const totalPages = data ? data.pagination.total_pages : 1;

  return (
    <>
      <div className="main-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>

        <div className="search-filter-bar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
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
            <svg className="filter-btn-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M2 4H16M4 9H14M6 14H12" stroke={isFilterOpen ? "#1B203C" : "#75787A"} strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <img src={`${BASE}/icons/svg-59.svg`} alt="List" style={{ width: 16, height: 16 }} />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <img src={`${BASE}/icons/svg-60.svg`} alt="Grid" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        <div className="worklist-container">
          {loading && (
            <div className="loading-spinner">
              <div className="spinner" />
            </div>
          )}
          {error && <div className="error-message">{error}</div>}
          {!loading && !error && data && data.clients.length === 0 && (
            <div className="empty-state">No tasks found.</div>
          )}
          {!loading && !error && data && data.clients.length > 0 && (
            <>
              <div className="flat-table-header">
                <div className="flat-table-header-cell client-col">
                  <span>Client</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-table-header-cell project-col">
                  <span>Project</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-table-header-cell step-col">
                  <span>Step</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-table-header-cell task-col">
                  <span>Task</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-table-header-cell status-col">
                  <span>Status</span>
                </div>
                <div className="flat-table-header-cell action-col" />
              </div>
              {getAllTasks().map((item, idx) => renderTableRow(item, idx))}
            </>
          )}
        </div>

        {data && (
          <div className="pagination-bar">
            <div className="pagination-left">
              <span className="pagination-info">Showing 1–10 of {data.pagination.total_items} results</span>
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
                onClick={() => handlePageChange(currentPage - 1)}
                style={{ opacity: currentPage === 1 ? 0.4 : 1 }}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" style={{ width: 16, height: 16 }} />
              </button>
              {[1, 2].slice(0, totalPages).map((page) => (
                <button
                  key={page}
                  className={`pagination-page-btn ${currentPage === page ? 'active' : ''}`}
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}
              <button
                className="pagination-nav-btn"
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>

      <button className="fab-button">
        <svg className="fab-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M10 4V16M4 10H16" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </button>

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
                  checked={pendingFilters.step_id.length === 0}
                  onChange={() => toggleAllFilter('step_id')}
                />
                <span className="filter-option-label">All</span>
              </label>
              {filterOptions?.steps.map((step) => (
                <label key={step.id} className="filter-option">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={pendingFilters.step_id.includes(step.id)}
                    onChange={() => togglePendingFilter('step_id', step.id)}
                  />
                  <span className="filter-option-label">{step.name}</span>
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