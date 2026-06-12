import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, get_task_filter_options, update_task_status } from '../api-client';
import type { Task, TaskListParams, TaskFilterOptions, TaskStatus, TaskType } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [params, setParams] = useState<TaskListParams>({
    page: 1,
    page_size: 10,
    sort_by: 'assigned_at',
    order: 'desc'
  });
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [viewMode] = useState<'flat' | 'grouped'>('flat');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['all']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['all']));
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set(['all']));
  const loadTasks = useCallback(async (p: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(p);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const opts = await get_task_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error(e); }
    };
    loadFilterOptions();
  }, []);
  useEffect(() => {
    loadTasks(params);
  }, [params, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [params, loadTasks]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setParams(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: TaskListParams['sort_by']) => {
    setParams(prev => ({
      ...prev,
      sort_by: field,
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setParams(prev => ({ ...prev, page }));
    }
  };
  const handlePageSizeChange = (size: number) => {
    setParams(prev => ({ ...prev, page_size: size, page: 1 }));
  };
  const getTaskTypeClass = (type: TaskType): string => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (clientId === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(clientId)) {
        next.delete(clientId);
        if (next.size === 0) next.add('all');
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectId === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(projectId)) {
        next.delete(projectId);
        if (next.size === 0) next.add('all');
      } else {
        next.add(projectId);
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
    const clientIds = selectedClients.has('all') ? undefined : Array.from(selectedClients);
    const projectIds = selectedProjects.has('all') ? undefined : Array.from(selectedProjects);
    const taskTypes = selectedTaskTypes.has('all') ? undefined : Array.from(selectedTaskTypes) as TaskType[];
    setParams(prev => ({
      ...prev,
      client_id: clientIds,
      project_id: projectIds,
      task_type: taskTypes,
      page: 1
    }));
    setIsFilterOpen(false);
  };
  const getActiveFilterCount = (): number => {
    let count = 0;
    if (!selectedClients.has('all')) count += selectedClients.size;
    if (!selectedProjects.has('all')) count += selectedProjects.size;
    if (!selectedTaskTypes.has('all')) count += selectedTaskTypes.size;
    return count;
  };
  const startItem = (params.page! - 1) * params.page_size! + 1;
  const endItem = Math.min(params.page! * params.page_size!, totalItems);
  const activeFilterCount = getActiveFilterCount();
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
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'active' : ''}`} onClick={() => setIsFilterOpen(!isFilterOpen)}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}>
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="grid" />
          </button>
        </div>
      </div>
      <div className="tasks-table-wrapper">
        <div className="tasks-table-header">
          <div className="tasks-table-header-row">
            <div className="tasks-table-header-cell client" onClick={() => handleSort('client_name')}>
              <span className="tasks-table-header-text">Client</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="tasks-table-header-icon" />
            </div>
            <div className="tasks-table-header-cell project" onClick={() => handleSort('project_name')}>
              <span className="tasks-table-header-text">Project</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="tasks-table-header-icon" />
            </div>
            <div className="tasks-table-header-cell step" onClick={() => handleSort('step_name')}>
              <span className="tasks-table-header-text">Step</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="tasks-table-header-icon" />
            </div>
            <div className="tasks-table-header-cell task" onClick={() => handleSort('task_type')}>
              <span className="tasks-table-header-text">Task</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="tasks-table-header-icon" />
            </div>
            <div className="tasks-table-header-cell status">
              <span className="tasks-table-header-text">Status</span>
            </div>
            <div className="tasks-table-header-cell actions" />
          </div>
        </div>
        {isFilterOpen && filterOptions && (
          <div className="filter-drawer">
            <div className="filter-drawer-header">
              <span className="filter-drawer-title">Filters</span>
            </div>
            <div className="filter-drawer-content">
              <div className="filter-column">
                <div className="filter-column-title">CLIENT</div>
                <div className="filter-option" onClick={() => toggleClientFilter('all')}>
                  <div className={`filter-checkbox ${selectedClients.has('all') ? 'checked' : ''}`}>
                    {selectedClients.has('all') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.clients.map(client => (
                  <div key={client.id} className="filter-option" onClick={() => toggleClientFilter(client.id)}>
                    <div className={`filter-checkbox ${selectedClients.has(client.id) ? 'checked' : ''}`}>
                      {selectedClients.has(client.id) && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                  </div>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">PROJECT</div>
                <div className="filter-option" onClick={() => toggleProjectFilter('all')}>
                  <div className={`filter-checkbox ${selectedProjects.has('all') ? 'checked' : ''}`}>
                    {selectedProjects.has('all') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.projects.map(project => (
                  <div key={project.id} className="filter-option" onClick={() => toggleProjectFilter(project.id)}>
                    <div className={`filter-checkbox ${selectedProjects.has(project.id) ? 'checked' : ''}`}>
                      {selectedProjects.has(project.id) && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{project.name}</span>
                  </div>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">TASK</div>
                <div className="filter-option" onClick={() => toggleTaskTypeFilter('all')}>
                  <div className={`filter-checkbox ${selectedTaskTypes.has('all') ? 'checked' : ''}`}>
                    {selectedTaskTypes.has('all') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.task_types.map(taskType => (
                  <div key={taskType} className="filter-option" onClick={() => toggleTaskTypeFilter(taskType)}>
                    <div className={`filter-checkbox ${selectedTaskTypes.has(taskType) ? 'checked' : ''}`}>
                      {selectedTaskTypes.has(taskType) && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{taskType}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="filter-drawer-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
        {error ? (
          <div className="empty-state">
            <span className="empty-state-text">Unable to load tasks. Please try again.</span>
            <button className="retry-btn" onClick={() => loadTasks(params)}>Retry</button>
          </div>
        ) : loading ? (
          <div className="loading-skeleton">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
              <div key={i} className="skeleton-row">
                <div className="skeleton-cell" style={{ width: 248 }} />
                <div className="skeleton-cell" style={{ width: 248 }} />
                <div className="skeleton-cell" style={{ width: 204 }} />
                <div className="skeleton-cell" style={{ width: 204 }} />
                <div className="skeleton-cell" style={{ width: 134 }} />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
          </div>
        ) : (
          <div className="tasks-table-body">
            {tasks.map(task => (
              <div key={task.id} className="tasks-table-row">
                <div className="tasks-table-cell client">
                  <span className="cell-client-name">{task.client_name}</span>
                </div>
                <div className="tasks-table-cell project">
                  <span className="cell-text">{task.project_name}</span>
                </div>
                <div className="tasks-table-cell step">
                  <span className="cell-text">{task.step_name}</span>
                </div>
                <div className="tasks-table-cell task">
                  <div className="cell-task-type">
                    <div className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="cell-task-label">{task.task_type}</span>
                  </div>
                </div>
                <div className="tasks-table-cell status">
                  <button
                    className={`status-btn ${task.status}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    {task.status === 'completed' ? (
                      <>
                        <span>Completed</span>
                        <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                      </>
                    ) : (
                      <span>{updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                    )}
                  </button>
                </div>
                <div className="tasks-table-cell actions" />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={params.page_size}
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
            disabled={params.page === 1}
            onClick={() => handlePageChange(params.page! - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`pagination-btn ${params.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              {page}
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={params.page === totalPages || totalPages === 0}
            onClick={() => handlePageChange(params.page! + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
    </div>
  );
}