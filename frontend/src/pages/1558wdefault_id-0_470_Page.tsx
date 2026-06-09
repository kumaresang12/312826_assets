import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskFilterOptions, TaskType, TaskStatus } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['All']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['All']));
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set(['All']));
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const clientNames = selectedClients.has('All') ? undefined : Array.from(selectedClients);
      const projectNames = selectedProjects.has('All') ? undefined : Array.from(selectedProjects);
      const taskTypes = selectedTaskTypes.has('All') ? undefined : Array.from(selectedTaskTypes) as TaskType[];
      const res: TaskListResponse = await get_tasks({
        search: params.search || undefined,
        client_name: clientNames,
        project_name: projectNames,
        task_type: taskTypes,
        sort_by: params.sort_by || sortBy,
        order: params.order || order,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
        view: viewMode,
      });
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, pagination.page, pagination.page_size, viewMode, selectedClients, selectedProjects, selectedTaskTypes]);
  useEffect(() => {
    loadTasks();
    get_task_filter_options().then(setFilterOptions).catch(console.error);
  }, []);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({ search, sort_by: sortBy, order, page: pagination.page, page_size: pagination.page_size });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, order, pagination.page, pagination.page_size, loadTasks]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({ search: value, sort_by: sortBy, order, page: 1, page_size: pagination.page_size });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: SortField) => {
    const newOrder: SortOrder = sortBy === field && order === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setOrder(newOrder);
    loadTasks({ search, sort_by: field, order: newOrder, page: 1, page_size: pagination.page_size });
  };
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.total_pages) return;
    loadTasks({ search, sort_by: sortBy, order, page: newPage, page_size: pagination.page_size });
  };
  const handlePageSizeChange = (newSize: number) => {
    loadTasks({ search, sort_by: sortBy, order, page: 1, page_size: newSize });
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypeClass = (type: TaskType): string => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleClientToggle = (clientName: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (clientName === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(clientName)) {
        next.delete(clientName);
        if (next.size === 0) next.add('All');
      } else {
        next.add(clientName);
      }
      return next;
    });
  };
  const handleProjectToggle = (projectName: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectName === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(projectName)) {
        next.delete(projectName);
        if (next.size === 0) next.add('All');
      } else {
        next.add(projectName);
      }
      return next;
    });
  };
  const handleTaskTypeToggle = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(taskType)) {
        next.delete(taskType);
        if (next.size === 0) next.add('All');
      } else {
        next.add(taskType);
      }
      return next;
    });
  };
  const handleClearAll = () => {
    setSelectedClients(new Set(['All']));
    setSelectedProjects(new Set(['All']));
    setSelectedTaskTypes(new Set(['All']));
  };
  const handleApplyFilters = () => {
    loadTasks({ search, sort_by: sortBy, order, page: 1, page_size: pagination.page_size });
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = (): number => {
    let count = 0;
    if (!selectedClients.has('All')) count += selectedClients.size;
    if (!selectedProjects.has('All')) count += selectedProjects.size;
    if (!selectedTaskTypes.has('All')) count += selectedTaskTypes.size;
    return count;
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadTasks()}>Retry</button>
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
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-106.svg" alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button 
          className={`filter-btn ${showFilterPanel ? 'filter-btn-active' : ''}`} 
          title="Filter"
          onClick={() => setShowFilterPanel(!showFilterPanel)}
        >
          <img src="/icons/material.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => { setViewMode('flat'); loadTasks({ search, sort_by: sortBy, order, page: 1, page_size: pagination.page_size }); }}
            title="List view"
          >
            <img src="/icons/svg-107.svg" alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => navigate('/worklist/grouped')}
            title="Grouped view"
          >
            <img src="/icons/svg-108.svg" alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="task-table-wrapper">
          <div className="task-table-header">
            <button className="task-table-header-cell col-client" onClick={() => handleSort('client_name')}>
              <span>Client</span>
              <img src="/icons/svg-109.svg" alt="Sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="task-table-header-cell col-project" onClick={() => handleSort('project_name')}>
              <span>Project</span>
              <img src="/icons/svg-109.svg" alt="Sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="task-table-header-cell col-step" onClick={() => handleSort('step_name')}>
              <span>Step</span>
              <img src="/icons/svg-109.svg" alt="Sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="task-table-header-cell col-task" onClick={() => handleSort('task_type')}>
              <span>Task</span>
              <img src="/icons/svg-109.svg" alt="Sort" style={{ width: 12, height: 12 }} />
            </button>
            <div className="task-table-header-cell col-status">
              <span>Status</span>
            </div>
            <div className="col-action" />
          </div>
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 1 }} />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">No tasks pending</div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="task-table-row">
                <div className="task-cell col-client">
                  <span className="task-cell-client">{task.client_name}</span>
                </div>
                <div className="task-cell col-project">
                  <span className="task-cell-text">{task.project_name}</span>
                </div>
                <div className="task-cell col-step">
                  <span className="task-cell-text">{task.step_name}</span>
                </div>
                <div className="task-cell col-task">
                  <div className="task-type-pill">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-label">{task.task_type}</span>
                  </div>
                </div>
                <div className="task-cell col-status">
                  <button
                    className={`status-btn ${task.status}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    {task.status === 'completed' ? (
                      <>
                        <span>Completed</span>
                        <img src="/icons/svg-114.svg" alt="Check" style={{ width: 13, height: 13 }} />
                      </>
                    ) : (
                      <span>{updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                    )}
                  </button>
                </div>
                <div className="task-cell col-action">
                  <button className="action-btn" title="Go to task">
                    <img src="/icons/svg-126.svg" alt="Arrow" style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {showFilterPanel && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedClients.has('All')}
                      onChange={() => handleClientToggle('All')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id || client.name} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedClients.has(client.name || '')}
                        onChange={() => handleClientToggle(client.name || '')}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-options">
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedProjects.has('All')}
                      onChange={() => handleProjectToggle('All')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id || project.name} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedProjects.has(project.name || '')}
                        onChange={() => handleProjectToggle(project.name || '')}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <div className="filter-options">
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedTaskTypes.has('All')}
                      onChange={() => handleTaskTypeToggle('All')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has(taskType)}
                        onChange={() => handleTaskTypeToggle(taskType)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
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
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            <img src="/icons/svg-125.svg" alt="Previous" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`pagination-btn ${pagination.page === p ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              <span>{p}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            <img src="/icons/svg-126.svg" alt="Next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}