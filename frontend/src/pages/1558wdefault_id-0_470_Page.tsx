import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks, get_filter_options, update_task_status } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, FilterOptions, TaskType, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

interface FilterState {
  clients: string[];
  projects: string[];
  taskTypes: TaskType[];
}

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ clients: [], projects: [], task_types: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    page: 1,
    page_size: 10,
    sort_by: 'assigned_at',
    order: 'desc'
  });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response: TaskListResponse = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadTasks(filters);
    loadFilterOptions();
  }, [loadTasks, loadFilterOptions, filters]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks, filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: TaskListParams['sort_by']) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field,
      order: prev.sort_by === field && prev.order === 'desc' ? 'asc' : 'desc',
      page: 1
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };

  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(`Task marked as ${newStatus}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewToggle = (mode: 'list' | 'grouped') => {
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    } else {
      setViewMode('list');
    }
  };

  const handleFilterToggle = () => {
    if (!showFilterPanel) {
      setTempFilters({ ...appliedFilters });
    }
    setShowFilterPanel(!showFilterPanel);
  };

  const handleClientToggle = (client: string) => {
    setTempFilters(prev => {
      if (client === 'All') {
        return { ...prev, clients: [] };
      }
      const isSelected = prev.clients.includes(client);
      return {
        ...prev,
        clients: isSelected
          ? prev.clients.filter(c => c !== client)
          : [...prev.clients, client]
      };
    });
  };

  const handleProjectToggle = (project: string) => {
    setTempFilters(prev => {
      if (project === 'All') {
        return { ...prev, projects: [] };
      }
      const isSelected = prev.projects.includes(project);
      return {
        ...prev,
        projects: isSelected
          ? prev.projects.filter(p => p !== project)
          : [...prev.projects, project]
      };
    });
  };

  const handleTaskTypeToggle = (taskType: TaskType | 'All') => {
    setTempFilters(prev => {
      if (taskType === 'All') {
        return { ...prev, taskTypes: [] };
      }
      const isSelected = prev.taskTypes.includes(taskType);
      return {
        ...prev,
        taskTypes: isSelected
          ? prev.taskTypes.filter(t => t !== taskType)
          : [...prev.taskTypes, taskType]
      };
    });
  };

  const handleClearFilters = () => {
    setTempFilters({ clients: [], projects: [], taskTypes: [] });
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...tempFilters });
    const newParams: TaskListParams = {
      ...filters,
      page: 1,
      client_name: tempFilters.clients.length > 0 ? tempFilters.clients : undefined,
      project_name: tempFilters.projects.length > 0 ? tempFilters.projects : undefined,
      task_type: tempFilters.taskTypes.length > 0 ? tempFilters.taskTypes : undefined
    };
    setFilters(newParams);
    setShowFilterPanel(false);
  };

  const getActiveFilterCount = (): number => {
    return appliedFilters.clients.length + appliedFilters.projects.length + appliedFilters.taskTypes.length;
  };

  const getTaskTypeClass = (taskType: TaskType): string => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const activeFilterCount = getActiveFilterCount();
  const tempFilterCount = tempFilters.clients.length + tempFilters.projects.length + tempFilters.taskTypes.length;

  if (error) {
    return (
      <div className="main-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadTasks(filters)}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-106.svg" alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button
          className={`filter-btn ${showFilterPanel || activeFilterCount > 0 ? 'active' : ''}`}
          title="Filter"
          onClick={handleFilterToggle}
        >
          <img src="/icons/material.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => handleViewToggle('list')}
            title="List view"
          >
            <img src="/icons/svg-107.svg" alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => handleViewToggle('grouped')}
            title="Grouped view"
          >
            <img src="/icons/svg-108.svg" alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="table-wrapper">
        <div className="table-container">
          <div className="table-header">
            <button className="table-header-cell" onClick={() => handleSort('client_name')}>
              Client
              <img src="/icons/svg-109.svg" alt="Sort" style={{ width: 12, height: 12, opacity: filters.sort_by === 'client_name' ? 1 : 0.5 }} />
            </button>
            <button className="table-header-cell" onClick={() => handleSort('project_name')}>
              Project
              <img src="/icons/svg-110.svg" alt="Sort" style={{ width: 12, height: 12, opacity: filters.sort_by === 'project_name' ? 1 : 0.5 }} />
            </button>
            <button className="table-header-cell" onClick={() => handleSort('step_name')}>
              Step
              <img src="/icons/svg-111.svg" alt="Sort" style={{ width: 12, height: 12, opacity: filters.sort_by === 'step_name' ? 1 : 0.5 }} />
            </button>
            <button className="table-header-cell" onClick={() => handleSort('task_type')}>
              Task
              <img src="/icons/svg-112.svg" alt="Sort" style={{ width: 12, height: 12, opacity: filters.sort_by === 'task_type' ? 1 : 0.5 }} />
            </button>
            <div className="table-header-cell">Status</div>
            <div className="table-header-cell" />
          </div>
          {loading ? (
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="skeleton-row loading-skeleton" />
            ))
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">
                {search || activeFilterCount > 0 ? 'No matching tasks found' : 'No tasks pending'}
              </p>
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="table-row">
                <div className="table-cell client">{task.client_name}</div>
                <div className="table-cell">{task.project_name}</div>
                <div className="table-cell">{task.step_name}</div>
                <div className="table-cell">
                  <div className="task-type">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-text">{task.task_type}</span>
                  </div>
                </div>
                <div className="table-cell">
                  <button
                    className={`status-btn ${task.status}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingId === task.id}
                  >
                    {task.status === 'completed' ? (
                      <>
                        Completed
                        <img src="/icons/svg-114.svg" alt="Check" style={{ width: 13, height: 13 }} />
                      </>
                    ) : (
                      updatingId === task.id ? 'Updating...' : 'Mark as Completed'
                    )}
                  </button>
                </div>
                <div className="table-cell">
                  <button className="row-action-btn" title="Go to step">
                    <img src="/icons/svg-126.svg" alt="Arrow" style={{ width: 16, height: 16, filter: 'brightness(0) invert(1)' }} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {showFilterPanel && (
          <div className="filter-panel">
            <div className="filter-panel-title">Filters</div>
            <div className="filter-panel-content">
              <div className="filter-column">
                <div className="filter-column-title">CLIENT</div>
                <label className="filter-option" onClick={() => handleClientToggle('All')}>
                  <div className={`filter-checkbox ${tempFilters.clients.length === 0 ? 'checked' : ''}`} />
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.clients.map((client) => (
                  <label key={client} className="filter-option" onClick={() => handleClientToggle(client)}>
                    <div className={`filter-checkbox ${tempFilters.clients.includes(client) ? 'checked' : ''}`} />
                    <span className="filter-option-label">{client}</span>
                  </label>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">PROJECT</div>
                <label className="filter-option" onClick={() => handleProjectToggle('All')}>
                  <div className={`filter-checkbox ${tempFilters.projects.length === 0 ? 'checked' : ''}`} />
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.projects.map((project) => (
                  <label key={project} className="filter-option" onClick={() => handleProjectToggle(project)}>
                    <div className={`filter-checkbox ${tempFilters.projects.includes(project) ? 'checked' : ''}`} />
                    <span className="filter-option-label">{project}</span>
                  </label>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">TASK</div>
                <label className="filter-option" onClick={() => handleTaskTypeToggle('All')}>
                  <div className={`filter-checkbox ${tempFilters.taskTypes.length === 0 ? 'checked' : ''}`} />
                  <span className="filter-option-label">All</span>
                </label>
                {TASK_TYPE_OPTIONS.map((taskType) => (
                  <label key={taskType} className="filter-option" onClick={() => handleTaskTypeToggle(taskType)}>
                    <div className={`filter-checkbox ${tempFilters.taskTypes.includes(taskType) ? 'checked' : ''}`} />
                    <span className="filter-option-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{tempFilterCount > 0 ? `(${tempFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="page-size-select">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-dropdown"
              value={pagination.page_size}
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
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            <img src="/icons/svg-125.svg" alt="Previous" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              className={`pagination-btn ${pagination.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              <span className="pagination-page">{page}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page === pagination.total_pages}
          >
            <img src="/icons/svg-126.svg" alt="Next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}