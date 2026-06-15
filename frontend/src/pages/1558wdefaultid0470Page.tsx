import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, complete_task, get_clients, get_projects, BASE } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskGroupedResponse, TaskGroupedParams, ClientTaskGroup, ProjectTaskGroup, Client, Project } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<TaskGroupedResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<keyof Task | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [clientsRes, projectsRes] = await Promise.all([
          get_clients({ page_size: 50 }),
          get_projects({ page_size: 50 }),
        ]);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch { /* ignore */ }
    };
    loadFilterOptions();
  }, []);
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res: TaskListResponse = await get_tasks({
        search: params.search || undefined,
        client_id: params.client_id,
        project_id: params.project_id,
        task_type: params.task_type,
        sort_by: params.sort_by || undefined,
        order: params.order || undefined,
        page: params.page || 1,
        page_size: params.page_size || 10,
      });
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: TaskGroupedParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res: TaskGroupedResponse = await get_tasks_grouped({
        search: params.search || undefined,
        clients_per_page: params.clients_per_page || 10,
      });
      setGroupedData(res);
      const allClients = new Set(res.clients.map(c => c.client_id));
      const allProjects = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClients);
      setExpandedProjects(allProjects);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (viewMode === 'flat') {
      loadTasks({ page: pagination.page, page_size: pagination.page_size, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
    } else {
      loadGroupedTasks({ clients_per_page: clientsPerPage });
    }
  }, [viewMode]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'flat') {
        loadTasks({ search: value, page: 1, page_size: pagination.page_size, sort_by: sortBy as string || undefined, order: sortOrder, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
      } else {
        loadGroupedTasks({ search: value, clients_per_page: clientsPerPage });
      }
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: keyof Task) => {
    const newOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(key);
    setSortOrder(newOrder);
    const sortMap: Record<string, string> = {
      client_name: 'client_name',
      project_name: 'project_name',
      step_name: 'step_name',
      task_type: 'task_type',
    };
    loadTasks({ search, page: 1, page_size: pagination.page_size, sort_by: sortMap[key as string] || undefined, order: newOrder, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
  };
  const handlePageChange = (page: number) => {
    loadTasks({ search, page, page_size: pagination.page_size, sort_by: sortBy as string || undefined, order: sortOrder, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
  };
  const handlePageSizeChange = (size: number) => {
    loadTasks({ search, page: 1, page_size: size, sort_by: sortBy as string || undefined, order: sortOrder, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
  };
  const handleClientsPerPageChange = (size: number) => {
    setClientsPerPage(size);
    loadGroupedTasks({ search, clients_per_page: size });
  };
  const handleComplete = async (id: string) => {
    setCompletingId(id);
    try {
      const updated = await complete_task(id);
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === id ? updated : t));
      } else {
        loadGroupedTasks({ search, clients_per_page: clientsPerPage });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompletingId(null);
    }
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
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]);
  };
  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
  };
  const toggleTaskTypeFilter = (taskType: string) => {
    setSelectedTaskTypes(prev => prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]);
  };
  const handleApplyFilters = () => {
    setShowFilterPanel(false);
    if (viewMode === 'flat') {
      loadTasks({ search, page: 1, page_size: pagination.page_size, sort_by: sortBy as string || undefined, order: sortOrder, client_id: selectedClients.length > 0 ? selectedClients : undefined, project_id: selectedProjects.length > 0 ? selectedProjects : undefined, task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined });
    }
  };
  const handleResetFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };
  const columns: Column<Task>[] = [
    { key: 'client_name', header: 'Client', className: 'col-client', sortable: true, render: (_, row) => <span className="cell-client">{row.client_name}</span> },
    { key: 'project_name', header: 'Project', className: 'col-project', sortable: true, render: (_, row) => <span className="cell-project">{row.project_name}</span> },
    { key: 'step_name', header: 'Step', className: 'col-step', sortable: true, render: (_, row) => <span className="cell-step">{row.step_name}</span> },
    { key: 'task_type', header: 'Task', className: 'col-task', sortable: true, render: (_, row) => (<span className="task-type"><span className={`task-type-dot ${getTaskTypeClass(row.task_type)}`} /><span className="task-type-label">{row.task_type}</span></span>) },
    { key: 'status', header: 'Status', className: 'col-status', render: (_, row) => (<div className="status-cell">{row.status === 'completed' ? (<span className="completed-badge"><span>Completed</span></span>) : (<button className="mark-complete-btn" onClick={() => handleComplete(row.id)} disabled={completingId === row.id}>{completingId === row.id ? 'Completing...' : 'Mark as Completed'}</button>)}</div>) },
  ];
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const handleViewModeChange = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
  };
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="grouped-container">
        {groupedData.clients.map((client: ClientTaskGroup) => (
          <div key={client.client_id} className="client-group">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <svg className="chevron-icon" viewBox="0 0 16 16" fill="none" stroke="#75787A" strokeWidth="1" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                <path d="M4 6L8 10L12 6" />
              </svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </button>
            {expandedClients.has(client.client_id) && client.projects.map((project: ProjectTaskGroup) => (
              <div key={project.project_id} className="project-group">
                <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                  <svg className="chevron-icon-sm" viewBox="0 0 14 14" fill="none" stroke="#75787A" strokeWidth="1" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    <path d="M4 5L7 9L10 5" />
                  </svg>
                  <span className="project-name">{project.project_name}</span>
                  <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                </button>
                {expandedProjects.has(project.project_id) && (
                  <div className="task-table-wrapper">
                    <div className="task-table-header">
                      <span className="th-step">STEP</span>
                      <span className="th-task">TASK</span>
                      <span className="th-status">STATUS</span>
                      <span className="th-actions"></span>
                    </div>
                    {project.tasks.map((task: Task) => (
                      <div key={task.id} className="task-row">
                        <span className="td-step">{task.step_name}</span>
                        <span className="td-task">
                          <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                          <span>{task.task_type}</span>
                        </span>
                        <span className="td-status">
                          {task.status === 'completed' ? (
                            <span className="completed-badge"><span>Completed</span></span>
                          ) : (
                            <button className="mark-complete-btn" onClick={() => handleComplete(task.id)} disabled={completingId === task.id}>
                              {completingId === task.id ? 'Completing...' : 'Mark as Completed'}
                            </button>
                          )}
                        </span>
                        <span className="td-actions"></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };
  const hasActiveFilters = selectedClients.length > 0 || selectedProjects.length > 0 || selectedTaskTypes.length > 0;
  return (
    <div className="main-wrapper">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <svg className="search-icon" viewBox="0 0 16 16" fill="none" stroke="#75787A" strokeWidth="1">
            <circle cx="7" cy="7" r="5" />
            <path d="M11 11L14 14" />
          </svg>
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <button className={`filter-btn ${showFilterPanel || hasActiveFilters ? 'active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)} aria-label="Filter">
          <img src={`${BASE}/icons/filter.svg`} alt="Filter" style={{ width: 18, height: 18 }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => handleViewModeChange('flat')} aria-label="List view">
            <svg viewBox="0 0 16 16" fill="none" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1">
              <path d="M2 4H14M2 8H14M2 12H14" />
            </svg>
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewModeChange('grouped')} aria-label="Grouped view">
            <svg viewBox="0 0 16 16" fill="none" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1">
              <rect x="11" y="11" width="4" height="4" />
              <rect x="1" y="11" width="4" height="4" />
              <rect x="6" y="1" width="4" height="4" />
              <path d="M3 8V11M8 5V8" />
            </svg>
          </button>
        </div>
      </div>
      {showFilterPanel && (
        <div className="filter-panel-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowFilterPanel(false); }}>
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-sections">
                <div className="filter-row">
                  <div className="filter-col">
                    <div className="filter-section">
                      <span className="filter-section-label">Client</span>
                      <div className="filter-checkboxes">
                        {clients.slice(0, 5).map(client => (
                          <label key={client.id} className="filter-checkbox-item" onClick={() => toggleClientFilter(client.id)}>
                            <div className={`filter-checkbox ${selectedClients.includes(client.id) ? 'checked' : ''}`}>
                              {selectedClients.includes(client.id) && (
                                <svg viewBox="0 0 10 10" fill="none" stroke="#FFFFFF" strokeWidth="2">
                                  <path d="M2 5L4 7L8 3" />
                                </svg>
                              )}
                            </div>
                            <span className="filter-checkbox-label">{client.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="filter-col">
                    <div className="filter-section">
                      <span className="filter-section-label">Project</span>
                      <div className="filter-checkboxes">
                        {projects.slice(0, 5).map(project => (
                          <label key={project.id} className="filter-checkbox-item" onClick={() => toggleProjectFilter(project.id)}>
                            <div className={`filter-checkbox ${selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                              {selectedProjects.includes(project.id) && (
                                <svg viewBox="0 0 10 10" fill="none" stroke="#FFFFFF" strokeWidth="2">
                                  <path d="M2 5L4 7L8 3" />
                                </svg>
                              )}
                            </div>
                            <span className="filter-checkbox-label">{project.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="filter-col">
                    <div className="filter-section">
                      <span className="filter-section-label">Task type</span>
                      <div className="filter-checkboxes">
                        {TASK_TYPE_OPTIONS.map(taskType => (
                          <label key={taskType} className="filter-checkbox-item" onClick={() => toggleTaskTypeFilter(taskType)}>
                            <div className={`filter-checkbox ${selectedTaskTypes.includes(taskType) ? 'checked' : ''}`}>
                              {selectedTaskTypes.includes(taskType) && (
                                <svg viewBox="0 0 10 10" fill="none" stroke="#FFFFFF" strokeWidth="2">
                                  <path d="M2 5L4 7L8 3" />
                                </svg>
                              )}
                            </div>
                            <span className="filter-checkbox-label">{taskType}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="filter-panel-actions">
              <button className="filter-btn-secondary" onClick={handleResetFilters}>Reset</button>
              <button className="filter-btn-primary" onClick={handleApplyFilters}>Apply Filters</button>
            </div>
          </div>
        </div>
      )}
      {error && <div style={{ color: 'var(--color-error)', marginBottom: 12 }}>{error}</div>}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      ) : viewMode === 'flat' ? (
        <DataTable data={tasks} columns={columns} onSort={handleSort} sortBy={sortBy} sortOrder={sortOrder} />
      ) : (
        renderGroupedView()
      )}
      {viewMode === 'flat' ? (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
            <div className="page-size-container">
              <span className="pagination-text">Results per page</span>
              <select className="page-size-select" value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page <= 1} aria-label="Previous page">
              <svg viewBox="0 0 16 16" fill="none" stroke="#75787A" strokeWidth="1"><path d="M10 4L6 8L10 12" /></svg>
            </button>
            {Array.from({ length: Math.min(pagination.total_pages, 3) }, (_, i) => i + 1).map(p => (
              <button key={p} className={`pagination-btn ${pagination.page === p ? 'active' : ''}`} onClick={() => handlePageChange(p)}><span>{p}</span></button>
            ))}
            <button className="pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page >= pagination.total_pages} aria-label="Next page">
              <svg viewBox="0 0 16 16" fill="none" stroke="#75787A" strokeWidth="1"><path d="M6 4L10 8L6 12" /></svg>
            </button>
          </div>
        </div>
      ) : (
        <div className="grouped-pagination">
          <span className="grouped-summary">{groupedData?.total_tasks || 0} tasks across {groupedData?.total_clients || 0} clients</span>
          <div className="clients-per-page">
            <span>Clients per page</span>
            <select className="page-size-select" value={clientsPerPage} onChange={(e) => handleClientsPerPageChange(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      )}
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}