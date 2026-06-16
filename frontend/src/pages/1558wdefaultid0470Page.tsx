import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, complete_task, list_clients, list_projects, BASE } from '../api-client';
import type { Task, TaskListParams, TaskStatus, Client, Project } from '../types';

interface FilterState {
  clients: string[];
  projects: string[];
  statuses: string[];
}

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState<TaskListParams['sort_by']>('created_at');
  const [order, setOrder] = useState<TaskListParams['order']>('desc');
  const [completing, setCompleting] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    clients: [],
    projects: [],
    statuses: [],
  });
  const [tempFilters, setTempFilters] = useState<FilterState>({
    clients: [],
    projects: [],
    statuses: [],
  });

  const statusOptions = [
    { value: 'review', label: 'Review' },
    { value: 'approval', label: 'Approval' },
    { value: 'input_required', label: 'Input Required' },
  ];

  const loadFilterOptions = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        list_clients({ page_size: 100 }),
        list_projects({ page_size: 100 }),
      ]);
      setClients(clientsRes.data);
      setProjects(projectsRes.data);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_tasks({
        search: params.search || undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || order,
        page: params.page || page,
        page_size: params.page_size || pageSize,
        client_id: filters.clients.length === 1 ? filters.clients[0] : undefined,
        project_id: filters.projects.length === 1 ? filters.projects[0] : undefined,
        status: filters.statuses.length === 1 ? filters.statuses[0] as TaskStatus : undefined,
      });
      setTasks(response.data);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, page, pageSize, filters]);

  useEffect(() => {
    loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize });
  }, [page, pageSize, sortBy, order, loadTasks, search, filters]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadTasks({ search: value, page: 1, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (column: TaskListParams['sort_by']) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const openFilterPanel = () => {
    setTempFilters({ ...filters });
    setShowFilterPanel(true);
  };

  const handleFilterToggle = (type: keyof FilterState, value: string) => {
    setTempFilters(prev => {
      const current = prev[type];
      if (current.includes(value)) {
        return { ...prev, [type]: current.filter(v => v !== value) };
      } else {
        return { ...prev, [type]: [...current, value] };
      }
    });
  };

  const handleAllToggle = (type: keyof FilterState, allSelected: boolean) => {
    if (allSelected) {
      setTempFilters(prev => ({ ...prev, [type]: [] }));
    }
  };

  const clearAllFilters = () => {
    setTempFilters({ clients: [], projects: [], statuses: [] });
  };

  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setPage(1);
    setShowFilterPanel(false);
  };

  const getActiveFilterCount = () => {
    return tempFilters.clients.length + tempFilters.projects.length + tempFilters.statuses.length;
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'review';
      case 'approval': return 'approval';
      case 'input_required': return 'input-required';
      case 'completed': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalItems);

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-row">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/container-14.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={openFilterPanel} style={{ borderColor: showFilterPanel ? 'var(--color-secondary)' : undefined }}>
            <img src={`${BASE}/icons/button-78.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <img src={`${BASE}/icons/button-78.svg`} alt="List" />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('grouped');
                navigate('/worklist/grouped');
              }}
            >
              <img src={`${BASE}/icons/button-79.svg`} alt="Grouped" />
            </button>
          </div>
        </div>
        {showFilterPanel && (
          <div className="filter-panel-overlay" onClick={() => setShowFilterPanel(false)}>
            <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-body">
                <div className="filter-section">
                  <span className="filter-section-label">CLIENT</span>
                  <div className="filter-checkbox-group">
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempFilters.clients.length === 0}
                        onChange={() => handleAllToggle('clients', tempFilters.clients.length === 0)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {clients.slice(0, 4).map((client) => (
                      <label key={client.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={tempFilters.clients.includes(client.id)}
                          onChange={() => handleFilterToggle('clients', client.id)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{client.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-section">
                  <span className="filter-section-label">PROJECT</span>
                  <div className="filter-checkbox-group">
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempFilters.projects.length === 0}
                        onChange={() => handleAllToggle('projects', tempFilters.projects.length === 0)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {projects.slice(0, 5).map((project) => (
                      <label key={project.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={tempFilters.projects.includes(project.id)}
                          onChange={() => handleFilterToggle('projects', project.id)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{project.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-section">
                  <span className="filter-section-label">TASK</span>
                  <div className="filter-checkbox-group">
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempFilters.statuses.length === 0}
                        onChange={() => handleAllToggle('statuses', tempFilters.statuses.length === 0)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {statusOptions.map((status) => (
                      <label key={status.value} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={tempFilters.statuses.includes(status.value)}
                          onChange={() => handleFilterToggle('statuses', status.value)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{status.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={clearAllFilters}>
                  Clear All
                </button>
                <button className="filter-apply-btn" onClick={applyFilters}>
                  Apply({getActiveFilterCount()})
                </button>
              </div>
            </div>
          </div>
        )}
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <>
            <div className="data-table-wrapper">
              <div className="data-table">
                <div className="data-table-header">
                  <div className="data-table-header-row">
                    <div className="data-table-header-cell client" onClick={() => handleSort('title')}>
                      <span className="data-table-header-text">Client</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="data-table-header-sort" />
                    </div>
                    <div className="data-table-header-cell project" onClick={() => handleSort('title')}>
                      <span className="data-table-header-text">Project</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="data-table-header-sort" />
                    </div>
                    <div className="data-table-header-cell step" onClick={() => handleSort('title')}>
                      <span className="data-table-header-text">Step</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="data-table-header-sort" />
                    </div>
                    <div className="data-table-header-cell task" onClick={() => handleSort('title')}>
                      <span className="data-table-header-text">Task</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="data-table-header-sort" />
                    </div>
                    <div className="data-table-header-cell status">
                      <span className="data-table-header-text">Status</span>
                    </div>
                    <div className="data-table-header-cell actions" />
                  </div>
                </div>
                <div className="data-table-body">
                  {tasks.map((task) => (
                    <div key={task.id} className="data-table-row">
                      <div className="data-table-cell client">
                        <span className="cell-client-text">{task.client_name}</span>
                      </div>
                      <div className="data-table-cell project">
                        <span className="cell-text">{task.project_name}</span>
                      </div>
                      <div className="data-table-cell step">
                        <span className="cell-text">{task.step_name}</span>
                      </div>
                      <div className="data-table-cell task">
                        <div className="status-badge">
                          <span className={`status-dot ${getStatusClass(task.status)}`} />
                          <span className="status-text">{getStatusLabel(task.status)}</span>
                        </div>
                      </div>
                      <div className="data-table-cell status">
                        {task.status === 'completed' ? (
                          <div className="completed-badge">
                            <span>Completed</span>
                            <img src={`${BASE}/icons/container-15.svg`} alt="Check" />
                          </div>
                        ) : (
                          <button
                            className="mark-completed-btn"
                            onClick={() => handleComplete(task.id)}
                            disabled={completing === task.id}
                          >
                            <span>{completing === task.id ? 'Completing...' : 'Mark as Completed'}</span>
                          </button>
                        )}
                      </div>
                      <div className="data-table-cell actions">
                        <button
                          style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0 }}
                          onClick={() => navigate(`/worklist/${task.id}`)}
                        >
                          ⋯
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="pagination-row">
              <div className="pagination-info">
                <span className="pagination-text">
                  Showing {startIndex}–{endIndex} of {totalItems} results
                </span>
                <div className="pagination-per-page">
                  <span className="pagination-text">Results per page</span>
                  <select
                    className="pagination-select"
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
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <img src={`${BASE}/icons/button-94.svg`} alt="Prev" />
                </button>
                {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`pagination-page ${page === p ? 'active' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <img src={`${BASE}/icons/button-95.svg`} alt="Next" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </>
  );
}