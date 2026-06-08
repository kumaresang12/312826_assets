import { useState, useEffect, useCallback, useMemo } from 'react';
import { get_tasks, get_task_filter_options, toggle_task_completion } from '../api-client';
import type { Task, TaskListParams, TaskFilterOptions, Pagination } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
interface GroupedClient {
  client_id: string;
  client_name: string;
  projects: GroupedProject[];
  taskCount: number;
}
interface GroupedProject {
  project_id: string;
  project_name: string;
  tasks: Task[];
  stepCount: number;
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [showFilter, setShowFilter] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks({ ...params, sort_by: sortBy, order: sortOrder, page: pagination.page, page_size: viewMode === 'grouped' ? 100 : pagination.page_size, search: search || undefined, client_id: selectedClients.length ? selectedClients : undefined, project_id: selectedProjects.length ? selectedProjects : undefined, task_type: selectedTaskTypes.length ? selectedTaskTypes : undefined });
      setTasks(res.items);
      setPagination(res.pagination);
      if (viewMode === 'grouped' && res.items.length > 0) {
        const clientIds = new Set(res.items.map(t => t.client_id));
        const projectIds = new Set(res.items.map(t => t.project_id));
        setExpandedClients(clientIds);
        setExpandedProjects(projectIds);
      }
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [sortBy, sortOrder, pagination.page, pagination.page_size, search, selectedClients, selectedProjects, selectedTaskTypes, viewMode]);
  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => {
    const loadOptions = async () => { try { const opts = await get_task_filter_options(); setFilterOptions(opts); } catch {} };
    loadOptions();
  }, []);
  useEffect(() => {
    const interval = setInterval(() => { loadTasks(); }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);
  const groupedData = useMemo((): GroupedClient[] => {
    const clientMap = new Map<string, GroupedClient>();
    tasks.forEach(task => {
      if (!clientMap.has(task.client_id)) {
        clientMap.set(task.client_id, { client_id: task.client_id, client_name: task.client_name, projects: [], taskCount: 0 });
      }
      const client = clientMap.get(task.client_id)!;
      client.taskCount++;
      let project = client.projects.find(p => p.project_id === task.project_id);
      if (!project) {
        project = { project_id: task.project_id, project_name: task.project_name, tasks: [], stepCount: 0 };
        client.projects.push(project);
      }
      project.tasks.push(task);
      const uniqueSteps = new Set(project.tasks.map(t => t.step_id));
      project.stepCount = uniqueSteps.size;
    });
    return Array.from(clientMap.values());
  }, [tasks]);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    setDebounceTimer(setTimeout(() => { setPagination(p => ({ ...p, page: 1 })); }, 300));
  };
  const handleSort = (field: string) => {
    const f = field as SortField;
    if (sortBy === f) { setSortOrder(o => o === 'asc' ? 'desc' : 'asc'); }
    else { setSortBy(f); setSortOrder('asc'); }
    setPagination(p => ({ ...p, page: 1 }));
  };
  const handleToggleComplete = async (task: Task) => {
    setTogglingId(task.id);
    try {
      const updated = await toggle_task_completion(task.id, { is_completed: !task.is_completed });
      setTasks(ts => ts.map(t => t.id === task.id ? updated : t));
      setToast(updated.is_completed ? 'Task completed' : 'Task marked pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) { setToast((e as Error).message); setTimeout(() => setToast(null), 3000); }
    finally { setTogglingId(null); }
  };
  const handlePageChange = (page: number) => { setPagination(p => ({ ...p, page })); };
  const handlePageSizeChange = (size: number) => { setPagination(p => ({ ...p, page_size: size, page: 1 })); };
  const activeFilterCount = selectedClients.length + selectedProjects.length + selectedTaskTypes.length;
  const handleApplyFilters = () => { setShowFilter(false); setPagination(p => ({ ...p, page: 1 })); };
  const handleClearFilters = () => { setSelectedClients([]); setSelectedProjects([]); setSelectedTaskTypes([]); };
  const toggleClientFilter = (id: string) => { setSelectedClients(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]); };
  const toggleProjectFilter = (id: string) => { setSelectedProjects(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]); };
  const toggleTaskTypeFilter = (t: string) => { setSelectedTaskTypes(s => s.includes(t) ? s.filter(x => x !== t) : [...s, t]); };
  const toggleAllClients = () => {
    if (filterOptions) {
      if (selectedClients.length === filterOptions.clients.length) { setSelectedClients([]); }
      else { setSelectedClients(filterOptions.clients.map(c => c.id)); }
    }
  };
  const toggleAllProjects = () => {
    if (filterOptions) {
      if (selectedProjects.length === filterOptions.projects.length) { setSelectedProjects([]); }
      else { setSelectedProjects(filterOptions.projects.map(p => p.id)); }
    }
  };
  const toggleAllTaskTypes = () => {
    if (filterOptions) {
      if (selectedTaskTypes.length === filterOptions.task_types.length) { setSelectedTaskTypes([]); }
      else { setSelectedTaskTypes([...filterOptions.task_types]); }
    }
  };
  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const getTaskDotClass = (type: string) => { if (type === 'Review') return 'review'; if (type === 'Approval') return 'approval'; return 'input-required'; };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const totalClients = groupedData.length;
  const totalTasks = tasks.length;
  if (error) {
    return (
      <div className="main-container">
        <div className="page-header"><h1 className="page-title">My Worklist</h1><p className="page-subtitle">Tasks assigned to you across all projects</p></div>
        <div className="error-state"><p>Unable to load tasks. Please try again.</p><button onClick={() => loadTasks()}>Retry</button></div>
      </div>
    );
  }
  return (
    <div className="main-container">
      <div className="page-header"><h1 className="page-title">My Worklist</h1><p className="page-subtitle">Tasks assigned to you across all projects</p></div>
      <div className="toolbar">
        <div className="search-input">
          <svg className="search-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="5"/><path d="M11 11l4 4"/></svg>
          <input type="text" placeholder="Search clients, projects or steps..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <button className={`toolbar-btn ${showFilter ? 'active' : ''}`} onClick={() => setShowFilter(!showFilter)} aria-label="Filter">
          <svg viewBox="0 0 18 18" fill="none" stroke={showFilter ? 'var(--color-secondary)' : 'var(--color-primary)'}><path d="M2 4h14M5 9h8M8 14h2"/></svg>
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')} aria-label="List view">
            <svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" fill="none"/></svg>
          </button>
          <div className="view-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')} aria-label="Grouped view">
            <svg viewBox="0 0 16 16"><rect x="1" y="1" width="4" height="4" stroke="currentColor" fill="none"/><rect x="1" y="11" width="4" height="4" stroke="currentColor" fill="none"/><rect x="6" y="1" width="4" height="4" stroke="currentColor" fill="none"/><path d="M3 8v3M8 5v3" stroke="currentColor"/></svg>
          </button>
        </div>
        {showFilter && (
          <>
            <div className="filter-backdrop" onClick={() => setShowFilter(false)} />
            <div className="filter-panel-overlay">
              <div className="filter-panel">
                <div className="filter-panel-header">
                  <h3 className="filter-panel-title">Filters</h3>
                </div>
                <div className="filter-panel-content">
                  <div className="filter-column">
                    <div className="filter-column-label">Client</div>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input type="checkbox" checked={filterOptions ? selectedClients.length === filterOptions.clients.length : false} onChange={toggleAllClients} />
                        <span className="filter-option-label">All</span>
                      </label>
                      {filterOptions?.clients.map(c => (
                        <label key={c.id} className="filter-option">
                          <input type="checkbox" checked={selectedClients.includes(c.id)} onChange={() => toggleClientFilter(c.id)} />
                          <span className="filter-option-label">{c.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-label">Project</div>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input type="checkbox" checked={filterOptions ? selectedProjects.length === filterOptions.projects.length : false} onChange={toggleAllProjects} />
                        <span className="filter-option-label">All</span>
                      </label>
                      {filterOptions?.projects.map(p => (
                        <label key={p.id} className="filter-option">
                          <input type="checkbox" checked={selectedProjects.includes(p.id)} onChange={() => toggleProjectFilter(p.id)} />
                          <span className="filter-option-label">{p.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-label">Task</div>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input type="checkbox" checked={filterOptions ? selectedTaskTypes.length === filterOptions.task_types.length : false} onChange={toggleAllTaskTypes} />
                        <span className="filter-option-label">All</span>
                      </label>
                      {filterOptions?.task_types.map(t => (
                        <label key={t} className="filter-option">
                          <input type="checkbox" checked={selectedTaskTypes.includes(t)} onChange={() => toggleTaskTypeFilter(t)} />
                          <span className="filter-option-label">{t}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="filter-panel-footer">
                  <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                  <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      {viewMode === 'list' ? (
        <>
          <div className="table-container">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th><button onClick={() => handleSort('client_name')}>Client <svg viewBox="0 0 12 12"><path d="M6 2v8M3 5l3-3 3 3M3 9l3-3 3 3" stroke="currentColor" fill="none" transform="translate(0,-1)"/></svg></button></th>
                    <th><button onClick={() => handleSort('project_name')}>Project <svg viewBox="0 0 12 12"><path d="M6 2v8M3 5l3-3 3 3M3 9l3-3 3 3" stroke="currentColor" fill="none" transform="translate(0,-1)"/></svg></button></th>
                    <th><button onClick={() => handleSort('step_name')}>Step <svg viewBox="0 0 12 12"><path d="M6 2v8M3 5l3-3 3 3M3 9l3-3 3 3" stroke="currentColor" fill="none" transform="translate(0,-1)"/></svg></button></th>
                    <th><button onClick={() => handleSort('task_type')}>Task <svg viewBox="0 0 12 12"><path d="M6 2v8M3 5l3-3 3 3M3 9l3-3 3 3" stroke="currentColor" fill="none" transform="translate(0,-1)"/></svg></button></th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}><td colSpan={5}><div className="loading-skeleton" style={{ height: 20 }} /></td></tr>
                  )) : tasks.length === 0 ? (
                    <tr><td colSpan={5} className="empty-state">{search ? 'No matching tasks found' : 'No tasks pending'}</td></tr>
                  ) : tasks.map(task => (
                    <tr key={task.id}>
                      <td className="cell-client">{task.client_name}</td>
                      <td className="cell-text">{task.project_name}</td>
                      <td className="cell-text">{task.step_name}</td>
                      <td><div className="task-type"><span className={`task-dot ${getTaskDotClass(task.task_type)}`} /><span>{task.task_type}</span></div></td>
                      <td>
                        <button className={`status-btn ${task.is_completed ? 'completed' : 'pending'}`} onClick={() => handleToggleComplete(task)} disabled={togglingId === task.id}>
                          {task.is_completed ? (<><span>Completed</span><svg viewBox="0 0 13 13"><path d="M2 7l3 3 6-6" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg></>) : (togglingId === task.id ? 'Updating...' : 'Mark as Completed')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <div className="page-size-select">
                <span className="pagination-text">Results per page</span>
                <select value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}><svg viewBox="0 0 16 16"><path d="M10 4l-4 4 4 4" stroke="currentColor" fill="none"/></svg></button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }).map((_, i) => {
                const p = i + 1;
                return <button key={p} className={`page-btn ${pagination.page === p ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>;
              })}
              <button className="page-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}><svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" stroke="currentColor" fill="none"/></svg></button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grouped-container">
            {loading ? (
              <div style={{ padding: 24 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
                ))}
              </div>
            ) : groupedData.length === 0 ? (
              <div className="empty-state">{search ? 'No matching tasks found' : 'No tasks pending'}</div>
            ) : (
              groupedData.slice(0, clientsPerPage).map(client => (
                <div key={client.client_id}>
                  <button className="client-header" onClick={() => toggleClientExpand(client.client_id)}>
                    <svg className={`client-chevron ${expandedClients.has(client.client_id) ? 'expanded' : ''}`} viewBox="0 0 16 16" fill="none">
                      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1"/>
                    </svg>
                    <span className="client-name">{client.client_name}</span>
                    <span className="client-meta">{client.projects.length} project{client.projects.length !== 1 ? 's' : ''} · {client.taskCount} task{client.taskCount !== 1 ? 's' : ''}</span>
                  </button>
                  {expandedClients.has(client.client_id) && client.projects.map(project => (
                    <div key={project.project_id} className="project-section">
                      <button className="project-header" onClick={() => toggleProjectExpand(project.project_id)}>
                        <svg className={`project-chevron ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`} viewBox="0 0 14 14" fill="none">
                          <path d="M4 5l3 4 3-4" stroke="currentColor" strokeWidth="1"/>
                        </svg>
                        <span className="project-name">{project.project_name}</span>
                        <span className="project-meta">{project.stepCount} step{project.stepCount !== 1 ? 's' : ''} · {project.tasks.length} task{project.tasks.length !== 1 ? 's' : ''}</span>
                      </button>
                      {expandedProjects.has(project.project_id) && (
                        <>
                          <div className="task-table-header">
                            <div className="task-col-step"><span className="task-col-label">Step</span></div>
                            <div className="task-col-task"><span className="task-col-label">Task</span></div>
                            <div className="task-col-status"><span className="task-col-label">Status</span></div>
                            <div className="task-col-action"></div>
                          </div>
                          {project.tasks.map(task => (
                            <div key={task.id} className="task-row">
                              <div className="task-col-step"><span className="task-step">{task.step_name}</span></div>
                              <div className="task-col-task">
                                <div className="task-type">
                                  <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                                  <span>{task.task_type}</span>
                                </div>
                              </div>
                              <div className="task-col-status">
                                <button className={`status-btn ${task.is_completed ? 'completed' : 'pending'}`} onClick={() => handleToggleComplete(task)} disabled={togglingId === task.id}>
                                  {task.is_completed ? (<><span>Completed</span><svg viewBox="0 0 13 13"><path d="M2 7l3 3 6-6" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg></>) : (togglingId === task.id ? 'Updating...' : 'Mark as Completed')}
                                </button>
                              </div>
                              <div className="task-col-action"></div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
          <div className="pagination-container">
            <div className="grouped-pagination">
              <span className="grouped-pagination-text">{totalTasks} tasks across {totalClients} clients</span>
              <div className="clients-per-page">
                <span className="grouped-pagination-text">Clients per page</span>
                <select value={clientsPerPage} onChange={e => setClientsPerPage(Number(e.target.value))}>
                  <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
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