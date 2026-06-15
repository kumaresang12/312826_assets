import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, complete_task, get_clients, get_projects, BASE } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskGroupedResponse, TaskGroupedClient, TaskGroupedProject, Client, Project } from '../types';
type SortField = 'client_name' | 'project_name' | 'created_at' | 'updated_at';
interface FilterState {
  clients: string[];
  projects: string[];
  taskTypes: string[];
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<TaskGroupedResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [completing, setCompleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [allClients, setAllClients] = useState<Client[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [filters, setFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const taskTypeOptions = ['Review', 'Approval', 'Input Required'];
  useEffect(() => {
    get_clients({ page_size: 100 }).then(r => setAllClients(r.items)).catch(() => {});
    get_projects({ page_size: 100 }).then(r => setAllProjects(r.items)).catch(() => {});
  }, []);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const response: TaskListResponse = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: { search?: string; client_id?: string[]; project_id?: string[]; task_type?: string[]; clients_per_page?: number }) => {
    setLoading(true);
    try {
      const response: TaskGroupedResponse = await get_tasks_grouped(params);
      setGroupedData(response);
      const clientIds = new Set(response.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (viewMode === 'list') {
      loadTasks({
        page: pagination.page,
        page_size: pagination.page_size,
        sort_by: sortBy,
        order,
        search: search || undefined,
        client_id: filters.clients.length > 0 ? filters.clients : undefined,
        project_id: filters.projects.length > 0 ? filters.projects : undefined,
        task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
      });
    } else {
      loadGroupedTasks({
        search: search || undefined,
        clients_per_page: clientsPerPage,
        client_id: filters.clients.length > 0 ? filters.clients : undefined,
        project_id: filters.projects.length > 0 ? filters.projects : undefined,
        task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
      });
    }
  }, [viewMode, pagination.page, pagination.page_size, sortBy, order, clientsPerPage, filters]);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'list') {
        loadTasks({
          page: 1,
          page_size: pagination.page_size,
          sort_by: sortBy,
          order,
          search: value || undefined,
          client_id: filters.clients.length > 0 ? filters.clients : undefined,
          project_id: filters.projects.length > 0 ? filters.projects : undefined,
          task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
        });
      } else {
        loadGroupedTasks({
          search: value || undefined,
          clients_per_page: clientsPerPage,
          client_id: filters.clients.length > 0 ? filters.clients : undefined,
          project_id: filters.projects.length > 0 ? filters.projects : undefined,
          task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
        });
      }
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };
  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      await complete_task(taskId);
      setToast('Task marked as completed');
      if (viewMode === 'list') {
        loadTasks({
          page: pagination.page,
          page_size: pagination.page_size,
          sort_by: sortBy,
          order,
          search: search || undefined,
          client_id: filters.clients.length > 0 ? filters.clients : undefined,
          project_id: filters.projects.length > 0 ? filters.projects : undefined,
          task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
        });
      } else {
        loadGroupedTasks({
          search: search || undefined,
          clients_per_page: clientsPerPage,
          client_id: filters.clients.length > 0 ? filters.clients : undefined,
          project_id: filters.projects.length > 0 ? filters.projects : undefined,
          task_type: filters.taskTypes.length > 0 ? filters.taskTypes : undefined
        });
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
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
  const openFilterPanel = () => {
    setTempFilters({ ...filters });
    setIsFilterOpen(true);
  };
  const toggleTempFilterClient = (clientId: string) => {
    setTempFilters(prev => {
      if (clientId === 'all') {
        return { ...prev, clients: [] };
      }
      const newClients = prev.clients.includes(clientId)
        ? prev.clients.filter(id => id !== clientId)
        : [...prev.clients, clientId];
      return { ...prev, clients: newClients };
    });
  };
  const toggleTempFilterProject = (projectId: string) => {
    setTempFilters(prev => {
      if (projectId === 'all') {
        return { ...prev, projects: [] };
      }
      const newProjects = prev.projects.includes(projectId)
        ? prev.projects.filter(id => id !== projectId)
        : [...prev.projects, projectId];
      return { ...prev, projects: newProjects };
    });
  };
  const toggleTempFilterTaskType = (taskType: string) => {
    setTempFilters(prev => {
      if (taskType === 'all') {
        return { ...prev, taskTypes: [] };
      }
      const newTaskTypes = prev.taskTypes.includes(taskType)
        ? prev.taskTypes.filter(t => t !== taskType)
        : [...prev.taskTypes, taskType];
      return { ...prev, taskTypes: newTaskTypes };
    });
  };
  const applyFilters = () => {
    setFilters(tempFilters);
    setIsFilterOpen(false);
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  const clearFilters = () => {
    setTempFilters({ clients: [], projects: [], taskTypes: [] });
  };
  const getActiveFilterCount = () => {
    return filters.clients.length + filters.projects.length + filters.taskTypes.length;
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="accordion-wrapper">
        {groupedData.clients.map((client: TaskGroupedClient) => (
          <div key={client.client_id} className="client-accordion">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <svg className="chevron-icon" viewBox="0 0 16 16" fill="none" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                <path d="M4 6l4 4 4-4" stroke="#75787A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
            </button>
            {expandedClients.has(client.client_id) && (
              <div className="client-content">
                {client.projects.map((project: TaskGroupedProject) => (
                  <div key={project.project_id} className="project-accordion">
                    <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                      <svg className="chevron-icon-sm" viewBox="0 0 14 14" fill="none" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                        <path d="M4 5l3 4 3-4" stroke="#75787A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                    </button>
                    {expandedProjects.has(project.project_id) && (
                      <div className="project-content">
                        <div className="task-table-header">
                          <span className="th-step">STEP</span>
                          <span className="th-task">TASK</span>
                          <span className="th-status">STATUS</span>
                          <span className="th-action"></span>
                        </div>
                        {project.steps.map(step => (
                          step.tasks.map(task => (
                            <div key={task.id} className="task-row">
                              <span className="td-step">{step.step_name}</span>
                              <span className="td-task">
                                <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                                <span>{task.task_type}</span>
                              </span>
                              <span className="td-status">
                                {task.status === 'completed' ? (
                                  <span className="btn-completed-grouped">Completed</span>
                                ) : (
                                  <button className="btn-mark-complete" onClick={() => handleComplete(task.id)} disabled={completing === task.id}>
                                    {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                                  </button>
                                )}
                              </span>
                              <span className="td-action"></span>
                            </div>
                          ))
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };
  const renderFilterPanel = () => {
    if (!isFilterOpen) return null;
    const activeCount = tempFilters.clients.length + tempFilters.projects.length + tempFilters.taskTypes.length;
    return (
      <div className="filter-panel">
        <div className="filter-panel-header">
          <span className="filter-panel-title">Filters</span>
        </div>
        <div className="filter-panel-content">
          <div className="filter-column">
            <div className="filter-column-title">CLIENT</div>
            <div className="filter-option" onClick={() => toggleTempFilterClient('all')}>
              <div className={`filter-checkbox ${tempFilters.clients.length === 0 ? 'checked' : ''}`}>
                {tempFilters.clients.length === 0 && (
                  <svg viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">All</span>
            </div>
            {allClients.slice(0, 5).map(client => (
              <div key={client.id} className="filter-option" onClick={() => toggleTempFilterClient(client.id)}>
                <div className={`filter-checkbox ${tempFilters.clients.includes(client.id) ? 'checked' : ''}`}>
                  {tempFilters.clients.includes(client.id) && (
                    <svg viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span className="filter-option-label">{client.name}</span>
              </div>
            ))}
          </div>
          <div className="filter-column">
            <div className="filter-column-title">PROJECT</div>
            <div className="filter-option" onClick={() => toggleTempFilterProject('all')}>
              <div className={`filter-checkbox ${tempFilters.projects.length === 0 ? 'checked' : ''}`}>
                {tempFilters.projects.length === 0 && (
                  <svg viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">All</span>
            </div>
            {allProjects.slice(0, 5).map(project => (
              <div key={project.id} className="filter-option" onClick={() => toggleTempFilterProject(project.id)}>
                <div className={`filter-checkbox ${tempFilters.projects.includes(project.id) ? 'checked' : ''}`}>
                  {tempFilters.projects.includes(project.id) && (
                    <svg viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span className="filter-option-label">{project.name}</span>
              </div>
            ))}
          </div>
          <div className="filter-column">
            <div className="filter-column-title">TASK</div>
            <div className="filter-option" onClick={() => toggleTempFilterTaskType('all')}>
              <div className={`filter-checkbox ${tempFilters.taskTypes.length === 0 ? 'checked' : ''}`}>
                {tempFilters.taskTypes.length === 0 && (
                  <svg viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">All</span>
            </div>
            {taskTypeOptions.map(taskType => (
              <div key={taskType} className="filter-option" onClick={() => toggleTempFilterTaskType(taskType)}>
                <div className={`filter-checkbox ${tempFilters.taskTypes.includes(taskType) ? 'checked' : ''}`}>
                  {tempFilters.taskTypes.includes(taskType) && (
                    <svg viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span className="filter-option-label">{taskType}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={clearFilters}>Clear All</button>
          <button className="filter-apply-btn" onClick={applyFilters}>
            Apply{activeCount > 0 ? `(${activeCount})` : ''}
          </button>
        </div>
      </div>
    );
  };
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="#75787A" strokeWidth="1"/>
            <path d="M11 11l3 3" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
          </svg>
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <button className={`filter-btn ${isFilterOpen || getActiveFilterCount() > 0 ? 'active' : ''}`} onClick={openFilterPanel} aria-label="Filter">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 4h14M4 9h10M6 14h6" stroke={isFilterOpen || getActiveFilterCount() > 0 ? '#1B203C' : '#75787A'} strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')} aria-label="List view">
            <svg viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h12M2 12h12" stroke={viewMode === 'list' ? '#1B203C' : '#75787A'} strokeWidth="1" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="view-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')} aria-label="Grouped view">
            <svg viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <rect x="11" y="1" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <rect x="6" y="11" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <path d="M3 5v3h5M13 5v3H8M8 8v3" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
            </svg>
          </button>
        </div>
      </div>
      {viewMode === 'list' ? (
        <>
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-client sortable" onClick={() => handleSort('client_name')}>
                    <div className="th-content">
                      <span>Client</span>
                      <svg className="sort-icon" viewBox="0 0 12 12" fill="none">
                        <path d="M6 2v8M8 8l-2 2-2-2M4 4l2-2 2 2" stroke={sortBy === 'client_name' ? '#1B203C' : '#75787A'} strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </th>
                  <th className="col-project sortable" onClick={() => handleSort('project_name')}>
                    <div className="th-content">
                      <span>Project</span>
                      <svg className="sort-icon" viewBox="0 0 12 12" fill="none">
                        <path d="M6 2v8M8 8l-2 2-2-2M4 4l2-2 2 2" stroke={sortBy === 'project_name' ? '#1B203C' : '#75787A'} strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  </th>
                  <th className="col-step"><div className="th-content"><span>Step</span></div></th>
                  <th className="col-task"><div className="th-content"><span>Task</span></div></th>
                  <th className="col-status">Status</th>
                  <th className="col-actions"></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6}><div className="loading-spinner">Loading...</div></td></tr>
                ) : tasks.length === 0 ? (
                  <tr><td colSpan={6}><div className="empty-state">No tasks found.</div></td></tr>
                ) : (
                  tasks.map(task => (
                    <tr key={task.id}>
                      <td className="cell-client">{task.client_name}</td>
                      <td className="cell-text">{task.project_name}</td>
                      <td className="cell-text">{task.step_name}</td>
                      <td>
                        <span className="task-type">
                          <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                          <span className="task-label">{task.task_type}</span>
                        </span>
                      </td>
                      <td className="status-cell">
                        {task.status === 'completed' ? (
                          <span className="btn-completed">Completed</span>
                        ) : (
                          <button className="btn-mark-complete" onClick={() => handleComplete(task.id)} disabled={completing === task.id}>
                            {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                          </button>
                        )}
                      </td>
                      <td></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {renderFilterPanel()}
          </div>
          <div className="pagination-wrapper">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <div className="page-size-select">
                <span className="pagination-text">Results per page</span>
                <select className="page-size-dropdown" value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)} aria-label="Previous page">
                <svg viewBox="0 0 16 16" fill="none"><path d="M10 4l-4 4 4 4" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(pageNum => (
                <button key={pageNum} className={`page-btn ${pagination.page === pageNum ? 'active' : ''}`} onClick={() => handlePageChange(pageNum)}>{pageNum}</button>
              ))}
              <button className="page-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)} aria-label="Next page">
                <svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div style={{ position: 'relative' }}>
            {loading ? (
              <div className="loading-spinner">Loading...</div>
            ) : groupedData && groupedData.clients.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              <div style={{ position: 'relative' }}>
                {renderGroupedView()}
                {renderFilterPanel()}
              </div>
            )}
          </div>
          <div className="grouped-pagination-wrapper">
            <div className="grouped-pagination-info">
              <span className="pagination-text">{groupedData?.total_tasks || 0} tasks across {groupedData?.total_clients || 0} clients</span>
              <div className="page-size-select">
                <span className="pagination-text">Clients per page</span>
                <select className="page-size-dropdown" value={clientsPerPage} onChange={e => setClientsPerPage(Number(e.target.value))}>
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