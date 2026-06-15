import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, get_worklist_filters, update_worklist_task_status } from '../api-client';
import type { WorklistTask, WorklistTasksParams, TaskStatus, WorklistFiltersResponse, TaskType } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

interface FilterState {
  clients: string[];
  projects: string[];
  taskTypes: TaskType[];
}

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });

  const loadTasks = useCallback(async (params: WorklistTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks(params);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const res = await get_worklist_filters();
      setFilterOptions(res);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    const params: WorklistTasksParams = {
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize
    };
    if (appliedFilters.clients.length > 0) {
      params.client_id = appliedFilters.clients;
    }
    if (appliedFilters.projects.length > 0) {
      params.project_id = appliedFilters.projects;
    }
    if (appliedFilters.taskTypes.length > 0) {
      params.task_type = appliedFilters.taskTypes;
    }
    loadTasks(params);
  }, [loadTasks, sortBy, order, page, pageSize, appliedFilters]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      const params: WorklistTasksParams = {
        search,
        sort_by: sortBy,
        order,
        page: 1,
        page_size: pageSize
      };
      if (appliedFilters.clients.length > 0) {
        params.client_id = appliedFilters.clients;
      }
      if (appliedFilters.projects.length > 0) {
        params.project_id = appliedFilters.projects;
      }
      if (appliedFilters.taskTypes.length > 0) {
        params.task_type = appliedFilters.taskTypes;
      }
      loadTasks(params);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      const params: WorklistTasksParams = {
        search,
        sort_by: sortBy,
        order,
        page,
        page_size: pageSize
      };
      if (appliedFilters.clients.length > 0) {
        params.client_id = appliedFilters.clients;
      }
      if (appliedFilters.projects.length > 0) {
        params.project_id = appliedFilters.projects;
      }
      if (appliedFilters.taskTypes.length > 0) {
        params.task_type = appliedFilters.taskTypes;
      }
      loadTasks(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks, search, sortBy, order, page, pageSize, appliedFilters]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const handleFilterToggle = () => {
    if (!isFilterPanelOpen) {
      setPendingFilters({ ...appliedFilters });
    }
    setIsFilterPanelOpen(!isFilterPanelOpen);
  };

  const handleClientFilterChange = (clientId: string) => {
    setPendingFilters(prev => {
      const clients = prev.clients.includes(clientId)
        ? prev.clients.filter(id => id !== clientId)
        : [...prev.clients, clientId];
      return { ...prev, clients };
    });
  };

  const handleProjectFilterChange = (projectId: string) => {
    setPendingFilters(prev => {
      const projects = prev.projects.includes(projectId)
        ? prev.projects.filter(id => id !== projectId)
        : [...prev.projects, projectId];
      return { ...prev, projects };
    });
  };

  const handleTaskTypeFilterChange = (taskType: TaskType) => {
    setPendingFilters(prev => {
      const taskTypes = prev.taskTypes.includes(taskType)
        ? prev.taskTypes.filter(t => t !== taskType)
        : [...prev.taskTypes, taskType];
      return { ...prev, taskTypes };
    });
  };

  const handleClearFilters = () => {
    setPendingFilters({ clients: [], projects: [], taskTypes: [] });
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...pendingFilters });
    setPage(1);
    setIsFilterPanelOpen(false);
  };

  const getActiveFilterCount = () => {
    return appliedFilters.clients.length + appliedFilters.projects.length + appliedFilters.taskTypes.length;
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (error && !loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <span className="error-state-text">Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={() => {
            const params: WorklistTasksParams = { search, sort_by: sortBy, order, page, page_size: pageSize };
            loadTasks(params);
          }}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterPanelOpen ? 'active' : ''}`} onClick={handleFilterToggle}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      <div className="table-wrapper">
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <div className="table-header-cell" onClick={() => handleSort('client_name')}>
                    <span>Client</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="table-header-cell" onClick={() => handleSort('project_name')}>
                    <span>Project</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="table-header-cell" onClick={() => handleSort('step_name')}>
                    <span>Step</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="table-header-cell" onClick={() => handleSort('task_type')}>
                    <span>Task</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: pageSize }).map((_, i) => (
                  <tr key={i}>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '75%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 28, width: 120 }} /></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id}>
                    <td><span className="cell-client">{task.client_name}</span></td>
                    <td><span className="cell-text">{task.project_name}</span></td>
                    <td><span className="cell-text">{task.step_name}</span></td>
                    <td>
                      <div className="task-badge">
                        <span className={`task-badge-dot ${task.task_type}`} />
                        <span className="task-badge-text">{getTaskTypeLabel(task.task_type)}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        className={`status-btn ${task.status}`}
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTask === task.id}
                      >
                        {task.status === 'completed' ? (
                          <>
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
                          </>
                        ) : (
                          <span>{updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}</span>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {isFilterPanelOpen && filterOptions && (
            <div className="filter-panel-overlay">
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-content">
                <div className="filter-column">
                  <div className="filter-column-title">CLIENT</div>
                  <FilterOption
                    label="All"
                    checked={pendingFilters.clients.length === 0}
                    onChange={() => setPendingFilters(prev => ({ ...prev, clients: [] }))}
                  />
                  {filterOptions.clients.map(client => (
                    <FilterOption
                      key={client.id}
                      label={client.name}
                      checked={pendingFilters.clients.includes(client.id)}
                      onChange={() => handleClientFilterChange(client.id)}
                    />
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">PROJECT</div>
                  <FilterOption
                    label="All"
                    checked={pendingFilters.projects.length === 0}
                    onChange={() => setPendingFilters(prev => ({ ...prev, projects: [] }))}
                  />
                  {filterOptions.projects.map(project => (
                    <FilterOption
                      key={project.id}
                      label={project.name}
                      checked={pendingFilters.projects.includes(project.id)}
                      onChange={() => handleProjectFilterChange(project.id)}
                    />
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">TASK</div>
                  <FilterOption
                    label="All"
                    checked={pendingFilters.taskTypes.length === 0}
                    onChange={() => setPendingFilters(prev => ({ ...prev, taskTypes: [] }))}
                  />
                  {filterOptions.task_types.map(taskType => (
                    <FilterOption
                      key={taskType}
                      label={getTaskTypeLabel(taskType)}
                      checked={pendingFilters.taskTypes.includes(taskType)}
                      onChange={() => handleTaskTypeFilterChange(taskType)}
                    />
                  ))}
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>
                  Apply({pendingFilters.clients.length + pendingFilters.projects.length + pendingFilters.taskTypes.length})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {totalItems > 0 ? startItem : 0}–{endItem} of {totalItems} results
          </span>
          <div className="page-size-selector">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`page-btn ${page === pageNum ? 'active' : ''}`}
                onClick={() => setPage(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button className="page-btn" disabled={page === totalPages || totalPages === 0} onClick={() => setPage(page + 1)}>
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

interface FilterOptionProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

function FilterOption({ label, checked, onChange }: FilterOptionProps) {
  return (
    <div className="filter-option" onClick={onChange}>
      <div className={`filter-checkbox ${checked ? 'checked' : ''}`}>
        {checked && (
          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
            <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span className="filter-option-label">{label}</span>
    </div>
  );
}