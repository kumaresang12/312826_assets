import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListResponse, GroupedTasksResponse, ClientTaskGroup, ProjectTaskGroup, TaskFilterOptions, TaskListParams, GroupedTasksParams, TaskType, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<TaskType[]>([]);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res: TaskListResponse = await get_tasks(params);
      setTasks(res.items);
      setTotalItems(res.total_items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: GroupedTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const res: GroupedTasksResponse = await get_tasks_grouped(params);
      setGroupedData(res);
      setTotalItems(res.total_tasks);
      setTotalClients(res.total_clients);
      setTotalPages(res.total_pages);
      const clientIds = new Set(res.clients.map(c => c.client_id));
      const projectIds = new Set<string>();
      res.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedClients(clientIds);
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const buildFlatParams = useCallback((): TaskListParams => {
    const params: TaskListParams = { page, page_size: pageSize, sort_by: sortBy, order: sortOrder };
    if (search) params.search = search;
    if (selectedClients.length === 1) params.client_id = selectedClients[0];
    if (selectedProjects.length === 1) params.project_id = selectedProjects[0];
    if (selectedTaskTypes.length === 1) params.task_type = selectedTaskTypes[0];
    return params;
  }, [page, pageSize, sortBy, sortOrder, search, selectedClients, selectedProjects, selectedTaskTypes]);
  const buildGroupedParams = useCallback((): GroupedTasksParams => {
    const params: GroupedTasksParams = { page, page_size: pageSize };
    if (search) params.search = search;
    if (selectedClients.length === 1) params.client_id = selectedClients[0];
    if (selectedProjects.length === 1) params.project_id = selectedProjects[0];
    if (selectedTaskTypes.length === 1) params.task_type = selectedTaskTypes[0];
    return params;
  }, [page, pageSize, search, selectedClients, selectedProjects, selectedTaskTypes]);
  useEffect(() => {
    if (viewMode === 'flat') {
      loadTasks(buildFlatParams());
    } else {
      loadGroupedTasks(buildGroupedParams());
    }
  }, [viewMode, loadTasks, loadGroupedTasks, buildFlatParams, buildGroupedParams]);
  useEffect(() => {
    const loadFilters = async () => {
      try {
        const opts = await get_task_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error(e); }
    };
    loadFilters();
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else if (groupedData) {
        const updated = { ...groupedData };
        updated.clients = updated.clients.map(c => ({
          ...c,
          projects: c.projects.map(p => ({
            ...p,
            tasks: p.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setGroupedData(updated);
      }
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handleOpenFilterDropdown = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setShowFilterDropdown(true);
  };
  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setPage(1);
    setShowFilterDropdown(false);
  };
  const handleClearFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };
  const handleClientToggle = (clientId: string) => {
    if (clientId === 'all') {
      if (tempSelectedClients.length === 0) {
        setTempSelectedClients([]);
      } else {
        setTempSelectedClients([]);
      }
    } else {
      setTempSelectedClients(prev =>
        prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
      );
    }
  };
  const handleProjectToggle = (projectId: string) => {
    if (projectId === 'all') {
      setTempSelectedProjects([]);
    } else {
      setTempSelectedProjects(prev =>
        prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
      );
    }
  };
  const handleTaskTypeToggle = (taskType: TaskType | 'all') => {
    if (taskType === 'all') {
      setTempSelectedTaskTypes([]);
    } else {
      setTempSelectedTaskTypes(prev =>
        prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
      );
    }
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };
  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const getTaskTypeDotClass = (taskType: TaskType): string => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const activeFilterCount = selectedClients.length + selectedProjects.length + selectedTaskTypes.length;
  if (error) {
    return (
      <div className="error-state">
        <div className="error-state-text">Unable to load tasks. Please try again.</div>
        <button className="btn-retry" onClick={() => viewMode === 'flat' ? loadTasks(buildFlatParams()) : loadGroupedTasks(buildGroupedParams())}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" viewBox="0 0 16 16">
            <circle cx="7" cy="7" r="5" strokeWidth="1"/>
            <path d="M11 11l3 3" strokeWidth="1"/>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="icon-btn-wrapper">
          <button className={`icon-btn ${showFilterDropdown ? 'active' : ''}`} onClick={handleOpenFilterDropdown} title="Filter">
            <svg viewBox="0 0 18 18"><path d="M2 4h14M4 9h10M6 14h6"/></svg>
          </button>
          {activeFilterCount > 0 && <span className="filter-active-count">{activeFilterCount}</span>}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')} title="List view">
            <svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12"/></svg>
          </button>
          <div className="view-toggle-divider"></div>
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')} title="Grouped view">
            <svg viewBox="0 0 16 16"><rect x="1" y="1" width="4" height="4"/><rect x="1" y="6" width="4" height="4"/><rect x="1" y="11" width="4" height="4"/><path d="M7 3h8M7 8h8M7 13h8"/></svg>
          </button>
        </div>
      </div>
      {showFilterDropdown && filterOptions && (
        <div className="filter-dropdown-overlay">
          <div className="filter-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-content">
              <div className="filter-column">
                <div className="filter-column-label">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.length === 0}
                      onChange={() => handleClientToggle('all')}
                    />
                    All
                  </label>
                  {filterOptions.clients.map(c => (
                    <label key={c.id} className="filter-checkbox-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(c.id)}
                        onChange={() => handleClientToggle(c.id)}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-label">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.length === 0}
                      onChange={() => handleProjectToggle('all')}
                    />
                    All
                  </label>
                  {filterOptions.projects.map(p => (
                    <label key={p.id} className="filter-checkbox-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(p.id)}
                        onChange={() => handleProjectToggle(p.id)}
                      />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-label">TASK</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.length === 0}
                      onChange={() => handleTaskTypeToggle('all')}
                    />
                    All
                  </label>
                  {TASK_TYPE_OPTIONS.map(t => (
                    <label key={t} className="filter-checkbox-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.includes(t)}
                        onChange={() => handleTaskTypeToggle(t)}
                      />
                      {t}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-dropdown-footer">
              <button onClick={handleClearFilters} className="filter-clear-btn">Clear All</button>
              <button onClick={handleApplyFilters} className="filter-apply-btn">
                Apply({tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length})
              </button>
            </div>
          </div>
        </div>
      )}
      {viewMode === 'flat' ? (
        <>
          <div className="task-table">
            <div className="task-table-header">
              <div className="table-header-cell" onClick={() => handleSort('client_name')}>
                Client
                <svg viewBox="0 0 12 12"><path d="M3 4h6M4 6h4M5 8h2"/></svg>
              </div>
              <div className="table-header-cell" onClick={() => handleSort('project_name')}>
                Project
                <svg viewBox="0 0 12 12"><path d="M3 4h6M4 6h4M5 8h2"/></svg>
              </div>
              <div className="table-header-cell" onClick={() => handleSort('step_name')}>
                Step
                <svg viewBox="0 0 12 12"><path d="M3 4h6M4 6h4M5 8h2"/></svg>
              </div>
              <div className="table-header-cell" onClick={() => handleSort('task_type')}>
                Task
                <svg viewBox="0 0 12 12"><path d="M3 4h6M4 6h4M5 8h2"/></svg>
              </div>
              <div className="table-header-cell">Status</div>
            </div>
            {loading ? (
              [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <div key={i} className="task-row">
                  <div className="task-cell"><div className="loading-skeleton" style={{ height: 16, width: '70%' }}></div></div>
                  <div className="task-cell"><div className="loading-skeleton" style={{ height: 16, width: '80%' }}></div></div>
                  <div className="task-cell"><div className="loading-skeleton" style={{ height: 16, width: '60%' }}></div></div>
                  <div className="task-cell"><div className="loading-skeleton" style={{ height: 16, width: '50%' }}></div></div>
                  <div className="task-cell"><div className="loading-skeleton" style={{ height: 28, width: 100 }}></div></div>
                </div>
              ))
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="var(--color-primary)" strokeWidth="1.5">
                  <rect x="8" y="8" width="32" height="32" rx="4"/>
                  <path d="M16 24l6 6 10-10"/>
                </svg>
                <div className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</div>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="task-row">
                  <div className="task-cell task-cell-client">{task.client_name}</div>
                  <div className="task-cell task-cell-secondary">{task.project_name}</div>
                  <div className="task-cell task-cell-secondary">{task.step_name}</div>
                  <div className="task-cell">
                    <div className="task-type">
                      <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`}></span>
                      <span>{task.task_type}</span>
                    </div>
                  </div>
                  <div className="task-cell task-status-cell">
                    {task.status === 'Completed' ? (
                      <button className="btn-completed" onClick={() => handleStatusToggle(task)} disabled={updatingTask === task.id}>
                        Completed
                        <svg viewBox="0 0 13 13"><path d="M2 7l3 3 6-6"/></svg>
                      </button>
                    ) : (
                      <button className="btn-mark-complete" onClick={() => handleStatusToggle(task)} disabled={updatingTask === task.id}>
                        {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="pagination-bar">
            <div className="pagination-info">
              <span>Showing {totalItems > 0 ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, totalItems)} of {totalItems} results</span>
              <div className="page-size-select">
                <span>Results per page</span>
                <select className="page-size-dropdown" value={pageSize} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
                <svg viewBox="0 0 16 16"><path d="M10 4l-4 4 4 4"/></svg>
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={page === totalPages || totalPages === 0} onClick={() => setPage(page + 1)}>
                <svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4"/></svg>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grouped-table">
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={i} className="client-accordion">
                  <div className="client-header"><div className="loading-skeleton" style={{ height: 21, width: 120 }}></div></div>
                </div>
              ))
            ) : !groupedData || groupedData.clients.length === 0 ? (
              <div className="empty-state">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="var(--color-primary)" strokeWidth="1.5">
                  <rect x="8" y="8" width="32" height="32" rx="4"/>
                  <path d="M16 24l6 6 10-10"/>
                </svg>
                <div className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</div>
              </div>
            ) : (
              groupedData.clients.map((client: ClientTaskGroup) => (
                <div key={client.client_id} className="client-accordion">
                  <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                    <svg className={`chevron-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`} viewBox="0 0 16 16">
                      <path d="M4 6l4 4 4-4"/>
                    </svg>
                    <span className="client-name">{client.client_name}</span>
                    <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                  </div>
                  {expandedClients.has(client.client_id) && (
                    <div className="client-content">
                      {client.projects.map((project: ProjectTaskGroup) => (
                        <div key={project.project_id} className="project-accordion">
                          <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                            <svg className={`chevron-icon small ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`} viewBox="0 0 14 14">
                              <path d="M4 5l3 3 3-3"/>
                            </svg>
                            <span className="project-name">{project.project_name}</span>
                            <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                          </div>
                          {expandedProjects.has(project.project_id) && (
                            <div className="project-content">
                              <div className="task-list-header">
                                <span className="col-step">STEP</span>
                                <span className="col-task">TASK</span>
                                <span className="col-status">STATUS</span>
                              </div>
                              {project.tasks.map((task: Task) => (
                                <div key={task.id} className="task-list-row">
                                  <span className="col-step">{task.step_name}</span>
                                  <span className="col-task">
                                    <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`}></span>
                                    {task.task_type}
                                  </span>
                                  <span className="col-status">
                                    {task.status === 'Completed' ? (
                                      <button className="btn-completed" onClick={() => handleStatusToggle(task)} disabled={updatingTask === task.id}>
                                        Completed
                                        <svg viewBox="0 0 13 13"><path d="M2 7l3 3 6-6"/></svg>
                                      </button>
                                    ) : (
                                      <button className="btn-mark-complete" onClick={() => handleStatusToggle(task)} disabled={updatingTask === task.id}>
                                        {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
                                      </button>
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="pagination-bar">
            <div className="pagination-info">
              <span>{totalItems} tasks across {totalClients} clients</span>
              <div className="page-size-select">
                <span>Clients per page</span>
                <select className="page-size-dropdown" value={pageSize} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}