import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskStatus, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAll, setClientAll] = useState(true);
  const [projectAll, setProjectAll] = useState(true);
  const [taskAll, setTaskAll] = useState(true);
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_task_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error(e);
    }
  }, []);
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response: TaskListResponse = await get_tasks({
        search: params.search || undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || order,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
        client_id: params.client_id,
        project_id: params.project_id,
        task_type: params.task_type,
      });
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, pagination.page, pagination.page_size]);
  useEffect(() => {
    loadTasks();
    loadFilterOptions();
    const interval = setInterval(() => { loadTasks(); }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks, loadFilterOptions]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: string) => {
    const newOrder = sortBy === field && order === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setOrder(newOrder);
    loadTasks({ sort_by: field, order: newOrder, page: 1 });
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    loadTasks({ page: newPage });
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    loadTasks({ page_size: newSize, page: 1 });
  };
  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    }
  };
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleClientToggle = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
    setClientAll(false);
  };
  const handleProjectToggle = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
    setProjectAll(false);
  };
  const handleTaskTypeToggle = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
    setTaskAll(false);
  };
  const handleClientAllToggle = () => {
    setClientAll(true);
    setSelectedClients(new Set());
  };
  const handleProjectAllToggle = () => {
    setProjectAll(true);
    setSelectedProjects(new Set());
  };
  const handleTaskAllToggle = () => {
    setTaskAll(true);
    setSelectedTaskTypes(new Set());
  };
  const handleClearAll = () => {
    setClientAll(true);
    setProjectAll(true);
    setTaskAll(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAll) count += selectedClients.size;
    if (!projectAll) count += selectedProjects.size;
    if (!taskAll) count += selectedTaskTypes.size;
    return count;
  };
  const handleApplyFilters = () => {
    const params: TaskListParams = { page: 1 };
    if (!clientAll && selectedClients.size > 0) {
      params.client_id = Array.from(selectedClients);
    }
    if (!projectAll && selectedProjects.size > 0) {
      params.project_id = Array.from(selectedProjects);
    }
    if (!taskAll && selectedTaskTypes.size > 0) {
      params.task_type = Array.from(selectedTaskTypes);
    }
    loadTasks(params);
    setFilterOpen(false);
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const activeFilterCount = getActiveFilterCount();
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${import.meta.env.BASE_URL}icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${filterOpen ? 'filter-btn-active' : ''}`} onClick={() => setFilterOpen(!filterOpen)}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 4h14M4 9h10M6 14h6" stroke={filterOpen ? '#1B203C' : '#75787A'} strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => handleViewToggle('flat')}>
            <img src={`${import.meta.env.BASE_URL}icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewToggle('grouped')}>
            <img src={`${import.meta.env.BASE_URL}icons/svg-108.svg`} alt="grid" />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        {error ? (
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={() => loadTasks()}>Retry</button>
          </div>
        ) : (
          <div className="table-container">
            <div className="table-header">
              <div className="table-header-cell client" onClick={() => handleSort('client_name')}>
                <span className="table-header-text">Client</span>
                <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="table-header-sort" />
              </div>
              <div className="table-header-cell project" onClick={() => handleSort('project_name')}>
                <span className="table-header-text">Project</span>
                <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="table-header-sort" />
              </div>
              <div className="table-header-cell step" onClick={() => handleSort('step_name')}>
                <span className="table-header-text">Step</span>
                <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="table-header-sort" />
              </div>
              <div className="table-header-cell task" onClick={() => handleSort('task_type')}>
                <span className="table-header-text">Task</span>
                <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="table-header-sort" />
              </div>
              <div className="table-header-cell status">
                <span className="table-header-text">Status</span>
              </div>
            </div>
            {loading ? (
              [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <div key={i} className="table-row">
                  <div className="table-cell client"><div className="loading-skeleton" style={{ width: '70%', height: 16 }} /></div>
                  <div className="table-cell project"><div className="loading-skeleton" style={{ width: '80%', height: 16 }} /></div>
                  <div className="table-cell step"><div className="loading-skeleton" style={{ width: '75%', height: 16 }} /></div>
                  <div className="table-cell task"><div className="loading-skeleton" style={{ width: '60%', height: 16 }} /></div>
                  <div className="table-cell status"><div className="loading-skeleton" style={{ width: 100, height: 28 }} /></div>
                </div>
              ))
            ) : tasks.length === 0 ? (
              <div className="empty-state">No tasks pending</div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="table-row">
                  <div className="table-cell client">
                    <span className="client-name">{task.client_name}</span>
                  </div>
                  <div className="table-cell project">
                    <span className="project-name">{task.project_name}</span>
                  </div>
                  <div className="table-cell step">
                    <span className="step-name">{task.step_name}</span>
                  </div>
                  <div className="table-cell task">
                    <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                    <span className="task-type">{task.task_type}</span>
                  </div>
                  <div className="table-cell status">
                    <button
                      className={`status-btn ${task.status}`}
                      onClick={() => handleStatusToggle(task)}
                      disabled={updatingId === task.id}
                    >
                      {task.status === 'completed' ? (
                        <>
                          <span>Completed</span>
                          <img src={`${import.meta.env.BASE_URL}icons/svg-114.svg`} alt="check" className="status-btn-check" />
                        </>
                      ) : (
                        <span>{updatingId === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
        {filterOpen && filterOptions && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <div className="filter-section-title">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={clientAll}
                      onChange={handleClientAllToggle}
                      className="filter-checkbox"
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedClients.has(client.id)}
                        onChange={() => handleClientToggle(client.id)}
                        className="filter-checkbox"
                      />
                      <span className="filter-option-text">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={projectAll}
                      onChange={handleProjectAllToggle}
                      className="filter-checkbox"
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedProjects.has(project.id)}
                        onChange={() => handleProjectToggle(project.id)}
                        className="filter-checkbox"
                      />
                      <span className="filter-option-text">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={taskAll}
                      onChange={handleTaskAllToggle}
                      className="filter-checkbox"
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has(taskType)}
                        onChange={() => handleTaskTypeToggle(taskType)}
                        className="filter-checkbox"
                      />
                      <span className="filter-option-text">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({activeFilterCount})
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div className="pagination-select-wrapper">
            <span className="pagination-text">Results per page</span>
            <div style={{ position: 'relative' }}>
              <select
                className="pagination-select"
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${import.meta.env.BASE_URL}icons/image.svg`} alt="dropdown" style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 5).map(page => (
            <button
              key={page}
              className={`pagination-btn ${pagination.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              <span className="pagination-btn-text">{page}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
    </div>
  );
}