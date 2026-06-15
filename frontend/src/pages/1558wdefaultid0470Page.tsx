import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, get_tasks_grouped, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskStatus, GroupedTasksResponse, ClientGroup, ProjectGroup, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [showFilters, setShowFilters] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{ clients: string[]; projects: string[]; taskTypes: string[] }>({ clients: [], projects: [], taskTypes: [] });
  const fetchFilterOptions = useCallback(async () => {
    try {
      const options = await get_task_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);
  useEffect(() => {
    fetchFilterOptions();
  }, [fetchFilterOptions]);
  const fetchTasks = useCallback(async (params: TaskListParams) => {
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
  const fetchGroupedTasks = useCallback(async (params: { search?: string; clients_per_page?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const response: GroupedTasksResponse = await get_tasks_grouped(params);
      setGroupedData(response);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (viewMode === 'flat') {
      fetchTasks({
        search,
        sort_by: sortBy,
        order,
        page: pagination.page,
        page_size: pagination.page_size,
        view: viewMode,
        client_id: appliedFilters.clients.length > 0 ? appliedFilters.clients : undefined,
        project_id: appliedFilters.projects.length > 0 ? appliedFilters.projects : undefined,
        task_type: appliedFilters.taskTypes.length > 0 ? appliedFilters.taskTypes : undefined
      });
    } else {
      fetchGroupedTasks({ search, clients_per_page: clientsPerPage });
    }
  }, [sortBy, order, pagination.page, pagination.page_size, viewMode, clientsPerPage, appliedFilters, fetchTasks, fetchGroupedTasks]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'flat') {
        fetchTasks({
          search,
          sort_by: sortBy,
          order,
          page: 1,
          page_size: pagination.page_size,
          view: viewMode,
          client_id: appliedFilters.clients.length > 0 ? appliedFilters.clients : undefined,
          project_id: appliedFilters.projects.length > 0 ? appliedFilters.projects : undefined,
          task_type: appliedFilters.taskTypes.length > 0 ? appliedFilters.taskTypes : undefined
        });
      } else {
        fetchGroupedTasks({ search, clients_per_page: clientsPerPage });
      }
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);
  const handleSort = (field: string) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else {
        if (groupedData) {
          const updatedClients = groupedData.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
            }))
          }));
          setGroupedData({ ...groupedData, clients: updatedClients });
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
  };
  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleToggleFilters = () => {
    if (!showFilters) {
      setSelectedClients(appliedFilters.clients);
      setSelectedProjects(appliedFilters.projects);
      setSelectedTaskTypes(appliedFilters.taskTypes);
    }
    setShowFilters(!showFilters);
  };
  const handleClientToggle = (clientId: string) => {
    if (clientId === 'all') {
      setSelectedClients([]);
    } else {
      setSelectedClients(prev => prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]);
    }
  };
  const handleProjectToggle = (projectId: string) => {
    if (projectId === 'all') {
      setSelectedProjects([]);
    } else {
      setSelectedProjects(prev => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
    }
  };
  const handleTaskTypeToggle = (taskType: string) => {
    if (taskType === 'all') {
      setSelectedTaskTypes([]);
    } else {
      setSelectedTaskTypes(prev => prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]);
    }
  };
  const handleApplyFilters = () => {
    setAppliedFilters({ clients: selectedClients, projects: selectedProjects, taskTypes: selectedTaskTypes });
    setShowFilters(false);
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };
  const getActiveFilterCount = () => {
    return appliedFilters.clients.length + appliedFilters.projects.length + appliedFilters.taskTypes.length;
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const renderFilterPanel = () => {
    if (!showFilters || !filterOptions) return null;
    return (
      <div className="filter-panel">
        <div className="filter-panel-header">
          <span className="filter-panel-title">Filters</span>
        </div>
        <div className="filter-panel-content">
          <div className="filter-column">
            <div className="filter-column-title">CLIENT</div>
            <div className="filter-checkbox-list">
              <label className="filter-checkbox-item" onClick={() => handleClientToggle('all')}>
                <div className={`filter-checkbox${selectedClients.length === 0 ? ' checked' : ''}`}>
                  {selectedClients.length === 0 && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </div>
                <span className="filter-checkbox-label">All</span>
              </label>
              {filterOptions.clients.map(client => (
                <label key={client.id} className="filter-checkbox-item" onClick={() => handleClientToggle(client.id)}>
                  <div className={`filter-checkbox${selectedClients.includes(client.id) ? ' checked' : ''}`}>
                    {selectedClients.includes(client.id) && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>
                  <span className="filter-checkbox-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-column">
            <div className="filter-column-title">PROJECT</div>
            <div className="filter-checkbox-list">
              <label className="filter-checkbox-item" onClick={() => handleProjectToggle('all')}>
                <div className={`filter-checkbox${selectedProjects.length === 0 ? ' checked' : ''}`}>
                  {selectedProjects.length === 0 && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </div>
                <span className="filter-checkbox-label">All</span>
              </label>
              {filterOptions.projects.map(project => (
                <label key={project.id} className="filter-checkbox-item" onClick={() => handleProjectToggle(project.id)}>
                  <div className={`filter-checkbox${selectedProjects.includes(project.id) ? ' checked' : ''}`}>
                    {selectedProjects.includes(project.id) && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>
                  <span className="filter-checkbox-label">{project.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-column">
            <div className="filter-column-title">TASK</div>
            <div className="filter-checkbox-list">
              <label className="filter-checkbox-item" onClick={() => handleTaskTypeToggle('all')}>
                <div className={`filter-checkbox${selectedTaskTypes.length === 0 ? ' checked' : ''}`}>
                  {selectedTaskTypes.length === 0 && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </div>
                <span className="filter-checkbox-label">All</span>
              </label>
              {filterOptions.task_types.map(taskType => (
                <label key={taskType} className="filter-checkbox-item" onClick={() => handleTaskTypeToggle(taskType)}>
                  <div className={`filter-checkbox${selectedTaskTypes.includes(taskType) ? ' checked' : ''}`}>
                    {selectedTaskTypes.includes(taskType) && <svg className="filter-checkbox-checkmark" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  </div>
                  <span className="filter-checkbox-label">{taskType}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="filter-panel-actions">
          <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
          <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply({selectedClients.length + selectedProjects.length + selectedTaskTypes.length})</button>
        </div>
      </div>
    );
  };
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <>
        <div className="grouped-task-container">
          {groupedData.clients.map((client: ClientGroup) => (
            <div key={client.client_id} className="client-accordion">
              <div className="client-header">
                <img src={`${BASE}/icons/svg-51.svg`} alt="expand" className="client-header-icon" />
                <span className="client-header-name">{client.client_name}</span>
                <span className="client-header-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </div>
              {client.projects.map((project: ProjectGroup) => (
                <div key={project.project_id} className="project-accordion">
                  <div className="project-header">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="expand" className="project-header-icon" />
                    <span className="project-header-name">{project.project_name}</span>
                    <span className="project-header-meta">{project.step_count} steps · {project.task_count} tasks</span>
                  </div>
                  <div className="grouped-task-table-header">
                    <span className="grouped-task-table-header-cell step">Step</span>
                    <span className="grouped-task-table-header-cell task">Task</span>
                    <span className="grouped-task-table-header-cell status">Status</span>
                  </div>
                  {project.tasks.map((task: Task) => (
                    <div key={task.id} className="grouped-task-row">
                      <div className="grouped-task-cell step">
                        <span className="grouped-task-cell step-name">{task.step_name}</span>
                      </div>
                      <div className="grouped-task-cell task">
                        <div className="task-type">
                          <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                          <span className="task-type-text">{task.task_type}</span>
                        </div>
                      </div>
                      <div className="grouped-task-cell status">
                        <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingTaskId === task.id}>
                          {task.status === 'completed' ? 'Completed' : (updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="grouped-pagination">
          <span className="grouped-pagination-text">{groupedData.total_tasks} tasks across {groupedData.total_clients} clients</span>
          <div className="grouped-pagination-select-wrapper">
            <span className="grouped-pagination-text">Clients per page</span>
            <select className="grouped-pagination-select" value={clientsPerPage} onChange={e => setClientsPerPage(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </>
    );
  };
  const renderFlatView = () => {
    return (
      <>
        <div className="task-table" style={{ position: 'relative' }}>
          <div className="task-table-header">
            <div className="task-table-header-cell client" onClick={() => handleSort('client_name')}>
              <span className="task-table-header-cell-text">Client</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-header-cell-icon" />
            </div>
            <div className="task-table-header-cell project" onClick={() => handleSort('project_name')}>
              <span className="task-table-header-cell-text">Project</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-header-cell-icon" />
            </div>
            <div className="task-table-header-cell step" onClick={() => handleSort('step_name')}>
              <span className="task-table-header-cell-text">Step</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-header-cell-icon" />
            </div>
            <div className="task-table-header-cell task" onClick={() => handleSort('task_type')}>
              <span className="task-table-header-cell-text">Task</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-header-cell-icon" />
            </div>
            <div className="task-table-header-cell status">
              <span className="task-table-header-cell-text">Status</span>
            </div>
          </div>
          {showFilters && renderFilterPanel()}
          {loading && (
            <div style={{ padding: 16 }}>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="task-table-row">
                  <div className="task-table-cell client"><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></div>
                  <div className="task-table-cell project"><div className="loading-skeleton" style={{ width: 150, height: 20 }} /></div>
                  <div className="task-table-cell step"><div className="loading-skeleton" style={{ width: 120, height: 20 }} /></div>
                  <div className="task-table-cell task"><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></div>
                  <div className="task-table-cell status"><div className="loading-skeleton" style={{ width: 100, height: 28 }} /></div>
                </div>
              ))}
            </div>
          )}
          {!loading && tasks.length === 0 && (
            <div className="empty-state">{search ? 'No matching tasks found' : 'No tasks pending'}</div>
          )}
          {!loading && tasks.map(task => (
            <div key={task.id} className="task-table-row">
              <div className="task-table-cell client">
                <span className="task-client-name">{task.client_name}</span>
              </div>
              <div className="task-table-cell project">
                <span className="task-project-name">{task.project_name}</span>
              </div>
              <div className="task-table-cell step">
                <span className="task-step-name">{task.step_name}</span>
              </div>
              <div className="task-table-cell task">
                <div className="task-type">
                  <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                  <span className="task-type-text">{task.task_type}</span>
                </div>
              </div>
              <div className="task-table-cell status">
                <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingTaskId === task.id}>
                  {task.status === 'completed' ? (
                    <>Completed<img src={`${BASE}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} /></>
                  ) : (updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed')}
                </button>
              </div>
            </div>
          ))}
        </div>
        {!loading && tasks.length > 0 && (
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <div className="pagination-per-page">
                <span className="pagination-text">Results per page</span>
                <select className="pagination-select" value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
                <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
              </button>
              {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 3).map(pageNum => (
                <button key={pageNum} className={`pagination-btn${pagination.page === pageNum ? ' active' : ''}`} onClick={() => handlePageChange(pageNum)}>
                  <span className="pagination-btn-text">{pageNum}</span>
                </button>
              ))}
              <button className="pagination-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
                <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
              </button>
            </div>
          </div>
        )}
      </>
    );
  };
  return (
    <>
      <div className="page-container page-container-with-filter">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-bar-container">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
            <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className={`filter-btn${showFilters || getActiveFilterCount() > 0 ? ' active' : ''}`} onClick={handleToggleFilters}>
            <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className={`view-toggle-btn${viewMode === 'flat' ? ' active' : ''}`} onClick={() => setViewMode('flat')}>
              <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
            </button>
            <div className="view-toggle-divider" />
            <button className={`view-toggle-btn${viewMode === 'grouped' ? ' active' : ''}`} onClick={() => setViewMode('grouped')}>
              <img src={`${BASE}/icons/svg-108.svg`} alt="grid" />
            </button>
          </div>
        </div>
        {error && (
          <div className="error-state">
            <p className="error-state-text">Unable to load tasks. Please try again.</p>
            <button className="error-state-btn" onClick={() => {
              if (viewMode === 'flat') {
                fetchTasks({ search, sort_by: sortBy, order, page: pagination.page, page_size: pagination.page_size, view: viewMode });
              } else {
                fetchGroupedTasks({ search, clients_per_page: clientsPerPage });
              }
            }}>Retry</button>
          </div>
        )}
        {!error && viewMode === 'flat' && renderFlatView()}
        {!error && viewMode === 'grouped' && !loading && renderGroupedView()}
        {!error && viewMode === 'grouped' && loading && (
          <div className="grouped-task-container">
            {[1, 2, 3].map(i => (
              <div key={i} style={{ padding: 16 }}>
                <div className="loading-skeleton" style={{ width: 200, height: 21, marginBottom: 12 }} />
                <div className="loading-skeleton" style={{ width: '100%', height: 150 }} />
              </div>
            ))}
          </div>
        )}
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </>
  );
}