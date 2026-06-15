import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, get_worklist_filters, update_worklist_task_status } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, WorklistFiltersResponse } from '../types';

interface FilterState {
  clients: string[];
  projects: string[];
  taskTypes: string[];
}

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [filters, setFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [activeFilterCount, setActiveFilterCount] = useState(0);

  const loadFilterOptions = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilterOptions(response);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistTaskListParams = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        order,
      };
      if (search) params.search = search;
      if (filters.clients.length === 1) params.client_id = filters.clients[0];
      if (filters.projects.length === 1) params.project_id = filters.projects[0];
      if (filters.taskTypes.length === 1) params.task_type = filters.taskTypes[0];
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, order, search, filters]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks();
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
      );
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const openFilter = () => {
    setTempFilters({ ...filters });
    setIsFilterOpen(true);
  };

  const closeFilter = () => {
    setIsFilterOpen(false);
  };

  const handleClientToggle = (clientId: string | 'all') => {
    if (clientId === 'all') {
      setTempFilters(prev => ({ ...prev, clients: [] }));
    } else {
      setTempFilters(prev => {
        const clients = prev.clients.includes(clientId)
          ? prev.clients.filter(c => c !== clientId)
          : [...prev.clients, clientId];
        return { ...prev, clients };
      });
    }
  };

  const handleProjectToggle = (projectId: string | 'all') => {
    if (projectId === 'all') {
      setTempFilters(prev => ({ ...prev, projects: [] }));
    } else {
      setTempFilters(prev => {
        const projects = prev.projects.includes(projectId)
          ? prev.projects.filter(p => p !== projectId)
          : [...prev.projects, projectId];
        return { ...prev, projects };
      });
    }
  };

  const handleTaskTypeToggle = (taskType: string | 'all') => {
    if (taskType === 'all') {
      setTempFilters(prev => ({ ...prev, taskTypes: [] }));
    } else {
      setTempFilters(prev => {
        const taskTypes = prev.taskTypes.includes(taskType)
          ? prev.taskTypes.filter(t => t !== taskType)
          : [...prev.taskTypes, taskType];
        return { ...prev, taskTypes };
      });
    }
  };

  const clearAllFilters = () => {
    setTempFilters({ clients: [], projects: [], taskTypes: [] });
  };

  const applyFilters = () => {
    setFilters({ ...tempFilters });
    const count = tempFilters.clients.length + tempFilters.projects.length + tempFilters.taskTypes.length;
    setActiveFilterCount(count);
    setPage(1);
    setIsFilterOpen(false);
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={openFilter}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" className="filter-icon" />
        </button>
        <div className="view-toggle">
          <button
            className={`view-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" className="view-btn-icon" />
          </button>
          <div className="view-divider" />
          <button
            className={`view-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grid" className="view-btn-icon" />
          </button>
        </div>
      </div>
      <div className="worklist-table">
        <div className="table-header">
          <div className="table-col col-client" onClick={() => handleSort('client_name')} style={{ cursor: 'pointer' }}>
            <span className="col-header-text">Client</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
          </div>
          <div className="table-col col-project" onClick={() => handleSort('project_name')} style={{ cursor: 'pointer' }}>
            <span className="col-header-text">Project</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
          </div>
          <div className="table-col col-step" onClick={() => handleSort('step_name')} style={{ cursor: 'pointer' }}>
            <span className="col-header-text">Step</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
          </div>
          <div className="table-col col-task" onClick={() => handleSort('task_type')} style={{ cursor: 'pointer' }}>
            <span className="col-header-text">Task</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
          </div>
          <div className="table-col col-status">
            <span className="col-header-text">Status</span>
          </div>
        </div>
        <div className="table-body">
          {loading && (
            <div className="loading-skeleton">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton-row">
                  <div className="skeleton-cell" style={{ width: 264 }} />
                  <div className="skeleton-cell" style={{ width: 264 }} />
                  <div className="skeleton-cell" style={{ width: 220 }} />
                  <div className="skeleton-cell" style={{ width: 220 }} />
                  <div className="skeleton-cell" style={{ width: 134 }} />
                </div>
              ))}
            </div>
          )}
          {error && (
            <div className="error-message">
              <p>Unable to load tasks. Please try again.</p>
              <button className="retry-btn" onClick={loadTasks}>Retry</button>
            </div>
          )}
          {!loading && !error && tasks.length === 0 && (
            <div className="empty-state">
              <p>No tasks found.</p>
            </div>
          )}
          {!loading && !error && tasks.map((task) => (
            <div key={task.id} className="table-row">
              <div className="cell-client">
                <span className="client-name">{task.client_name}</span>
              </div>
              <div className="cell-project">
                <span className="project-name">{task.project_name}</span>
              </div>
              <div className="cell-step">
                <span className="step-name">{task.step_name}</span>
              </div>
              <div className="cell-task">
                <div className="task-type">
                  <span className={`task-dot ${task.task_type}`} />
                  <span className="task-label">{formatTaskType(task.task_type)}</span>
                </div>
              </div>
              <div className="cell-status">
                <button
                  className={`status-btn ${task.status}`}
                  onClick={() => handleStatusToggle(task)}
                  disabled={updatingId === task.id}
                >
                  {task.status === 'completed' ? (
                    <>
                      Completed
                      <img src={`${BASE}/icons/svg-114.svg`} alt="check" className="completed-icon" />
                    </>
                  ) : (
                    updatingId === task.id ? 'Updating...' : 'Mark as Completed'
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {!loading && !error && tasks.length > 0 && (
        <div className="pagination-footer">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startItem}–{endItem} of {totalItems} results
            </span>
            <div className="page-size-select">
              <span className="pagination-text">Results per page</span>
              <select
                className="page-size-dropdown"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button
              className="page-btn nav"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="prev" className="page-nav-icon" />
            </button>
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  className={`page-btn number ${page === pageNum ? 'active' : ''}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              className="page-btn nav"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              <img src={`${BASE}/icons/svg-126.svg`} alt="next" className="page-nav-icon" />
            </button>
          </div>
        </div>
      )}
      {isFilterOpen && (
        <>
          <div className="filter-overlay" onClick={closeFilter} />
          <div className="filter-drawer">
            <div className="filter-header">
              <span className="filter-title">Filters</span>
            </div>
            <div className="filter-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.clients.length === 0}
                      onChange={() => handleClientToggle('all')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions?.clients.map((client) => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempFilters.clients.includes(client.id)}
                        onChange={() => handleClientToggle(client.id)}
                      />
                      <span className="checkbox-custom" />
                      <span className="filter-option-text">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.projects.length === 0}
                      onChange={() => handleProjectToggle('all')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions?.projects.map((project) => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempFilters.projects.includes(project.id)}
                        onChange={() => handleProjectToggle(project.id)}
                      />
                      <span className="checkbox-custom" />
                      <span className="filter-option-text">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.taskTypes.length === 0}
                      onChange={() => handleTaskTypeToggle('all')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.taskTypes.includes('review')}
                      onChange={() => handleTaskTypeToggle('review')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">Review</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.taskTypes.includes('approval')}
                      onChange={() => handleTaskTypeToggle('approval')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">Approval</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.taskTypes.includes('input_required')}
                      onChange={() => handleTaskTypeToggle('input_required')}
                    />
                    <span className="checkbox-custom" />
                    <span className="filter-option-text">Input Required</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="filter-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>
                Clear All
              </button>
              <button className="filter-apply-btn" onClick={applyFilters}>
                Apply({tempFilters.clients.length + tempFilters.projects.length + tempFilters.taskTypes.length || activeFilterCount})
              </button>
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}