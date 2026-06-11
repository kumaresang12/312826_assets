import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, get_task_filter_options, update_task_status } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskFilterOptions } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['all']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['all']));
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set(['all']));
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await get_task_filter_options();
        setFilterOptions(options);
      } catch (e) {
        console.error('Failed to load filter options', e);
      }
    };
    loadFilterOptions();
  }, []);
  const buildFilterParams = useCallback((): TaskListParams => {
    const params: TaskListParams = {
      search,
      sort_by: sortBy,
      order,
      page: pagination.page,
      page_size: pagination.page_size,
    };
    if (!selectedClients.has('all') && selectedClients.size > 0) {
      params.client_name = Array.from(selectedClients);
    }
    if (!selectedProjects.has('all') && selectedProjects.size > 0) {
      params.project_name = Array.from(selectedProjects);
    }
    if (!selectedTaskTypes.has('all') && selectedTaskTypes.size > 0) {
      params.task_type = Array.from(selectedTaskTypes);
    }
    return params;
  }, [search, sortBy, order, pagination.page, pagination.page_size, selectedClients, selectedProjects, selectedTaskTypes]);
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
  useEffect(() => {
    loadTasks(buildFilterParams());
  }, [sortBy, order, pagination.page, pagination.page_size, loadTasks, buildFilterParams]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPagination(prev => ({ ...prev, page: 1 }));
      loadTasks({ ...buildFilterParams(), page: 1 });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);
  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
  };
  const toggleClientFilter = (clientName: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (clientName === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(clientName)) {
        next.delete(clientName);
        if (next.size === 0) next.add('all');
      } else {
        next.add(clientName);
      }
      return next;
    });
  };
  const toggleProjectFilter = (projectName: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectName === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(projectName)) {
        next.delete(projectName);
        if (next.size === 0) next.add('all');
      } else {
        next.add(projectName);
      }
      return next;
    });
  };
  const toggleTaskTypeFilter = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(taskType)) {
        next.delete(taskType);
        if (next.size === 0) next.add('all');
      } else {
        next.add(taskType);
      }
      return next;
    });
  };
  const clearAllFilters = () => {
    setSelectedClients(new Set(['all']));
    setSelectedProjects(new Set(['all']));
    setSelectedTaskTypes(new Set(['all']));
  };
  const applyFilters = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadTasks({ ...buildFilterParams(), page: 1 });
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!selectedClients.has('all')) count += selectedClients.size;
    if (!selectedProjects.has('all')) count += selectedProjects.size;
    if (!selectedTaskTypes.has('all')) count += selectedTaskTypes.size;
    return count;
  };
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  if (error) {
    return (
      <div className="page-container">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadTasks(buildFilterParams())}>
            Retry
          </button>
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
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button 
          className={`filter-btn ${showFilterPanel ? 'active' : ''}`}
          onClick={() => setShowFilterPanel(!showFilterPanel)}
        >
          <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button 
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} 
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button 
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} 
            onClick={() => setViewMode('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="table-wrapper">
        <div className="table-container">
          <div className="table-header">
            <button className="table-header-cell client" onClick={() => handleSort('client_name')}>
              <span className="table-header-text">Client</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
            </button>
            <button className="table-header-cell project" onClick={() => handleSort('project_name')}>
              <span className="table-header-text">Project</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
            </button>
            <button className="table-header-cell step" onClick={() => handleSort('step_name')}>
              <span className="table-header-text">Step</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
            </button>
            <button className="table-header-cell task" onClick={() => handleSort('task_type')}>
              <span className="table-header-text">Task</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
            </button>
            <div className="table-header-cell status">
              <span className="table-header-text">Status</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-state">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 1 }} />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">No tasks found</div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="table-row">
                <div className="table-cell client">
                  <span className="cell-text-bold">{task.client_name}</span>
                </div>
                <div className="table-cell project">
                  <span className="cell-text">{task.project_name}</span>
                </div>
                <div className="table-cell step">
                  <span className="cell-text">{task.step_name}</span>
                </div>
                <div className="table-cell task">
                  <div className="task-type-pill">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-text">{task.task_type}</span>
                  </div>
                </div>
                <div className="table-cell status">
                  <button 
                    className={`status-btn ${task.status}`} 
                    onClick={() => handleStatusToggle(task)} 
                    disabled={updatingId === task.id}
                  >
                    {task.status === 'completed' ? (
                      <>
                        Completed
                        <img src={`${BASE}/icons/svg-114.svg`} alt="check" className="check-icon" />
                      </>
                    ) : (
                      'Mark as Completed'
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {showFilterPanel && filterOptions && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-column">
                <div className="filter-column-title">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleClientFilter('all')}>
                    <div className={`filter-checkbox ${selectedClients.has('all') ? 'checked' : ''}`}>
                      {selectedClients.has('all') && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.clients.map((client) => (
                    <label key={client.id || client.name} className="filter-option" onClick={() => toggleClientFilter(client.name || '')}>
                      <div className={`filter-checkbox ${selectedClients.has(client.name || '') ? 'checked' : ''}`}>
                        {selectedClients.has(client.name || '') && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleProjectFilter('all')}>
                    <div className={`filter-checkbox ${selectedProjects.has('all') ? 'checked' : ''}`}>
                      {selectedProjects.has('all') && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.projects.map((project) => (
                    <label key={project.id || project.name} className="filter-option" onClick={() => toggleProjectFilter(project.name || '')}>
                      <div className={`filter-checkbox ${selectedProjects.has(project.name || '') ? 'checked' : ''}`}>
                        {selectedProjects.has(project.name || '') && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleTaskTypeFilter('all')}>
                    <div className={`filter-checkbox ${selectedTaskTypes.has('all') ? 'checked' : ''}`}>
                      {selectedTaskTypes.has('all') && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.task_types.map((taskType) => (
                    <label key={taskType} className="filter-option" onClick={() => toggleTaskTypeFilter(taskType)}>
                      <div className={`filter-checkbox ${selectedTaskTypes.has(taskType) ? 'checked' : ''}`}>
                        {selectedTaskTypes.has(taskType) && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters}>
                Apply{getActiveFilterCount() > 0 ? `(${getActiveFilterCount()})` : ''}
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
          <div className="page-size-selector">
            <span className="pagination-text">Results per page</span>
            <select 
              className="page-size-select" 
              value={pagination.page_size} 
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
            className="page-btn" 
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {[...Array(pagination.total_pages)].map((_, i) => (
            <button 
              key={i + 1}
              className={`page-btn ${pagination.page === i + 1 ? 'active' : ''}`}
              onClick={() => handlePageChange(i + 1)}
            >
              {i + 1}
            </button>
          )).slice(0, 3)}
          <button 
            className="page-btn" 
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
    </div>
  );
}