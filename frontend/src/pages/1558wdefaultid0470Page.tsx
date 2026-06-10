import React, { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_task_filter_options, update_task_status } from '../api-client';
import type { TaskListParams, TaskListResponse, Task, TaskStatus, TaskFilterOptions, FilterOption } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{ clients: string[]; projects: string[]; taskTypes: string[] }>({ clients: [], projects: [], taskTypes: [] });
  const [sortBy, setSortBy] = useState<'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at'>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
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
      const options = await get_task_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);
  useEffect(() => {
    const params: TaskListParams = {
      search,
      page: pagination.page,
      page_size: pagination.page_size,
      sort_by: sortBy,
      order: sortOrder,
      client_id: appliedFilters.clients.length > 0 ? appliedFilters.clients : undefined,
      project_id: appliedFilters.projects.length > 0 ? appliedFilters.projects : undefined,
      task_type: appliedFilters.taskTypes.length > 0 ? appliedFilters.taskTypes : undefined
    };
    loadTasks(params);
  }, [pagination.page, pagination.page_size, sortBy, sortOrder, appliedFilters, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      const params: TaskListParams = {
        search,
        page: pagination.page,
        page_size: pagination.page_size,
        sort_by: sortBy,
        order: sortOrder,
        client_id: appliedFilters.clients.length > 0 ? appliedFilters.clients : undefined,
        project_id: appliedFilters.projects.length > 0 ? appliedFilters.projects : undefined,
        task_type: appliedFilters.taskTypes.length > 0 ? appliedFilters.taskTypes : undefined
      };
      loadTasks(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [search, pagination.page, pagination.page_size, sortBy, sortOrder, appliedFilters, loadTasks]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: TaskListParams = {
        search: value,
        page: 1,
        page_size: pagination.page_size,
        sort_by: sortBy,
        order: sortOrder,
        client_id: appliedFilters.clients.length > 0 ? appliedFilters.clients : undefined,
        project_id: appliedFilters.projects.length > 0 ? appliedFilters.projects : undefined,
        task_type: appliedFilters.taskTypes.length > 0 ? appliedFilters.taskTypes : undefined
      };
      loadTasks(params);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleStatusToggle = async (taskId: string, currentStatus: TaskStatus) => {
    setUpdatingTask(taskId);
    const newStatus: TaskStatus = currentStatus === 'Mark as Completed' ? 'Completed' : 'Mark as Completed';
    try {
      await update_task_status(taskId, { status: newStatus });
      setTasks(prev => prev.map(task => task.id === taskId ? { ...task, status: newStatus } : task));
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPagination(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };
  const handleSort = (column: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at') => {
    if (sortBy === column) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };
  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => {
      if (clientId === 'all') {
        return prev.length === filterOptions?.clients.length ? [] : filterOptions?.clients.map(c => c.id) || [];
      }
      return prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId];
    });
  };
  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => {
      if (projectId === 'all') {
        return prev.length === filterOptions?.projects.length ? [] : filterOptions?.projects.map(p => p.id) || [];
      }
      return prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId];
    });
  };
  const toggleTaskTypeFilter = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      if (taskType === 'all') {
        return prev.length === filterOptions?.task_types.length ? [] : filterOptions?.task_types || [];
      }
      return prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType];
    });
  };
  const handleApplyFilters = () => {
    setAppliedFilters({ clients: selectedClients, projects: selectedProjects, taskTypes: selectedTaskTypes });
    setPagination(prev => ({ ...prev, page: 1 }));
    setShowFilterPanel(false);
  };
  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };
  const getActiveFilterCount = () => {
    return appliedFilters.clients.length + appliedFilters.projects.length + appliedFilters.taskTypes.length;
  };
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const renderFlatTable = () => (
    <div className="flat-table-wrapper">
      <div className="flat-table-header">
        <div className="flat-header-cell client-col" onClick={() => handleSort('client_name')}>
          <span>Client</span>
          <img src="/icons/svg-109.svg" alt="sort" className="sort-icon" />
        </div>
        <div className="flat-header-cell project-col" onClick={() => handleSort('project_name')}>
          <span>Project</span>
          <img src="/icons/svg-109.svg" alt="sort" className="sort-icon" />
        </div>
        <div className="flat-header-cell step-col" onClick={() => handleSort('step_name')}>
          <span>Step</span>
          <img src="/icons/svg-109.svg" alt="sort" className="sort-icon" />
        </div>
        <div className="flat-header-cell task-col" onClick={() => handleSort('task_type')}>
          <span>Task</span>
          <img src="/icons/svg-109.svg" alt="sort" className="sort-icon" />
        </div>
        <div className="flat-header-cell status-col">
          <span>Status</span>
        </div>
        <div className="flat-header-cell action-col"></div>
      </div>
      {loading ? (
        [1, 2, 3, 4, 5].map(i => (
          <div key={i} className="flat-task-row">
            <div className="flat-task-cell client-col"><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></div>
            <div className="flat-task-cell project-col"><div className="loading-skeleton" style={{ width: 140, height: 20 }} /></div>
            <div className="flat-task-cell step-col"><div className="loading-skeleton" style={{ width: 120, height: 20 }} /></div>
            <div className="flat-task-cell task-col"><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></div>
            <div className="flat-task-cell status-col"><div className="loading-skeleton" style={{ width: 100, height: 28 }} /></div>
          </div>
        ))
      ) : tasks.length === 0 ? (
        <div className="empty-state"><span className="empty-state-text">No tasks found</span></div>
      ) : (
        tasks.map(task => (
          <div key={task.id} className="flat-task-row">
            <div className="flat-task-cell client-col">
              <span className="client-name">{task.client_name}</span>
            </div>
            <div className="flat-task-cell project-col">
              <span className="project-name">{task.project_name}</span>
            </div>
            <div className="flat-task-cell step-col">
              <span className="step-name">{task.step_name}</span>
            </div>
            <div className="flat-task-cell task-col">
              <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
              <span className="task-type-label">{task.task_type}</span>
            </div>
            <div className="flat-task-cell status-col">
              <button
                className={`status-btn ${task.status === 'Completed' ? 'completed' : 'pending'}`}
                onClick={() => handleStatusToggle(task.id, task.status)}
                disabled={updatingTask === task.id}
              >
                {task.status === 'Completed' ? (
                  <>
                    <span>Completed</span>
                    <img src="/icons/svg-114.svg" alt="check" />
                  </>
                ) : (
                  updatingTask === task.id ? 'Updating...' : 'Mark as Completed'
                )}
              </button>
            </div>
            <div className="flat-task-cell action-col"></div>
          </div>
        ))
      )}
    </div>
  );
  const renderFilterPanel = () => (
    <div className="filter-panel">
      <div className="filter-panel-header">Filters</div>
      <div className="filter-columns">
        <div className="filter-column">
          <div className="filter-column-title">CLIENT</div>
          <div className="filter-option" onClick={() => toggleClientFilter('all')}>
            <div className={`filter-checkbox ${selectedClients.length === filterOptions?.clients.length ? 'checked' : ''}`} />
            <span className="filter-option-label">All</span>
          </div>
          {filterOptions?.clients.map(client => (
            <div key={client.id} className="filter-option" onClick={() => toggleClientFilter(client.id)}>
              <div className={`filter-checkbox ${selectedClients.includes(client.id) ? 'checked' : ''}`} />
              <span className="filter-option-label">{client.name}</span>
            </div>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">PROJECT</div>
          <div className="filter-option" onClick={() => toggleProjectFilter('all')}>
            <div className={`filter-checkbox ${selectedProjects.length === filterOptions?.projects.length ? 'checked' : ''}`} />
            <span className="filter-option-label">All</span>
          </div>
          {filterOptions?.projects.map(project => (
            <div key={project.id} className="filter-option" onClick={() => toggleProjectFilter(project.id)}>
              <div className={`filter-checkbox ${selectedProjects.includes(project.id) ? 'checked' : ''}`} />
              <span className="filter-option-label">{project.name}</span>
            </div>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">TASK</div>
          <div className="filter-option" onClick={() => toggleTaskTypeFilter('all')}>
            <div className={`filter-checkbox ${selectedTaskTypes.length === filterOptions?.task_types.length ? 'checked' : ''}`} />
            <span className="filter-option-label">All</span>
          </div>
          {filterOptions?.task_types.map(taskType => (
            <div key={taskType} className="filter-option" onClick={() => toggleTaskTypeFilter(taskType)}>
              <div className={`filter-checkbox ${selectedTaskTypes.includes(taskType) ? 'checked' : ''}`} />
              <span className="filter-option-label">{taskType}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="filter-panel-footer">
        <button className="clear-all-btn" onClick={handleClearFilters}>Clear All</button>
        <button className="apply-btn" onClick={handleApplyFilters}>
          Apply({selectedClients.length + selectedProjects.length + selectedTaskTypes.length})
        </button>
      </div>
    </div>
  );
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
          <img src="/icons/svg-106.svg" alt="search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={handleSearchChange} />
        </div>
        <div className="filter-wrapper">
          <button className={`filter-btn ${showFilterPanel || getActiveFilterCount() > 0 ? 'active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
            <img src="/icons/material.svg" alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          {showFilterPanel && renderFilterPanel()}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src="/icons/svg-107.svg" alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')}>
            <img src="/icons/svg-108.svg" alt="grouped" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <span>Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={() => loadTasks({ search, page: pagination.page, page_size: pagination.page_size, sort_by: sortBy, order: sortOrder })}>Retry</button>
        </div>
      ) : (
        renderFlatTable()
      )}
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Results per page</span>
            <select className="page-size-select" value={pagination.page_size} onChange={handlePageSizeChange}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="page-btn" disabled={pagination.page === 1} onClick={() => handlePageChange(pagination.page - 1)}>
            <img src="/icons/svg-125.svg" alt="prev" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 2) }, (_, i) => i + 1).map(page => (
            <button key={page} className={`page-btn ${pagination.page === page ? 'active' : ''}`} onClick={() => handlePageChange(page)}>
              {page}
            </button>
          ))}
          <button className="page-btn" disabled={pagination.page === pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
            <img src="/icons/svg-126.svg" alt="next" />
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