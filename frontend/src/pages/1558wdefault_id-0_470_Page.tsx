import { useState, useEffect, useCallback, useRef } from 'react';
import { get_worklist_tasks, get_worklist_tasks_grouped, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistGroupedResponse, GroupedClient, GroupedProject, FilterOptions, WorklistTaskListParams, WorklistGroupedParams, TaskStatus } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [groupedData, setGroupedData] = useState<WorklistGroupedResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [showFilters, setShowFilters] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({ clients: [], projects: [], task_types: [] });
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTypesSelected, setAllTypesSelected] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const filterRef = useRef<HTMLDivElement>(null);
  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    try {
      const res = await get_worklist_tasks(params);
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setToast('Unable to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    try {
      const res = await get_worklist_tasks_grouped(params);
      setGroupedData(res);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setToast('Unable to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);
  const buildParams = useCallback((): WorklistTaskListParams => ({
    search: search || undefined,
    client: selectedClients.length > 0 && !allClientsSelected ? selectedClients : undefined,
    project: selectedProjects.length > 0 && !allProjectsSelected ? selectedProjects : undefined,
    task_type: selectedTypes.length > 0 && !allTypesSelected ? selectedTypes : undefined,
    sort_by: sortBy,
    order: sortOrder,
    page: pagination.page,
    page_size: pagination.page_size,
    view,
  }), [search, selectedClients, selectedProjects, selectedTypes, allClientsSelected, allProjectsSelected, allTypesSelected, sortBy, sortOrder, pagination.page, pagination.page_size, view]);
  const buildGroupedParams = useCallback((): WorklistGroupedParams => ({
    search: search || undefined,
    client: selectedClients.length > 0 && !allClientsSelected ? selectedClients : undefined,
    project: selectedProjects.length > 0 && !allProjectsSelected ? selectedProjects : undefined,
    task_type: selectedTypes.length > 0 && !allTypesSelected ? selectedTypes : undefined,
    clients_page: 1,
    clients_per_page: clientsPerPage,
  }), [search, selectedClients, selectedProjects, selectedTypes, allClientsSelected, allProjectsSelected, allTypesSelected, clientsPerPage]);
  useEffect(() => {
    if (view === 'grouped') {
      loadGroupedTasks(buildGroupedParams());
    } else {
      loadTasks(buildParams());
    }
    const interval = setInterval(() => {
      if (view === 'grouped') {
        loadGroupedTasks(buildGroupedParams());
      } else {
        loadTasks(buildParams());
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [view, loadTasks, loadGroupedTasks, buildParams, buildGroupedParams]);
  useEffect(() => {
    const loadFilters = async () => {
      try {
        const opts = await get_worklist_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error(e); }
    };
    loadFilters();
  }, []);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setShowFilters(false);
      }
    };
    if (showFilters) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilters]);
  const handleSearch = (val: string) => {
    setSearch(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      if (view === 'grouped') {
        loadGroupedTasks({ ...buildGroupedParams(), search: val || undefined });
      } else {
        loadTasks({ ...buildParams(), search: val || undefined, page: 1 });
        setPagination(p => ({ ...p, page: 1 }));
      }
    }, 300));
  };
  const handleSort = (field: SortField) => {
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setSortOrder(newOrder);
    loadTasks({ ...buildParams(), sort_by: field, order: newOrder, page: 1 });
    setPagination(p => ({ ...p, page: 1 }));
  };
  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdating(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      if (view === 'grouped') {
        loadGroupedTasks(buildGroupedParams());
      } else {
        setTasks(ts => ts.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast('Failed to update task status');
    } finally {
      setUpdating(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(p => ({ ...p, page: newPage }));
    loadTasks({ ...buildParams(), page: newPage });
  };
  const handlePageSizeChange = (size: number) => {
    setPagination(p => ({ ...p, page_size: size, page: 1 }));
    loadTasks({ ...buildParams(), page_size: size, page: 1 });
  };
  const handleClientsPerPageChange = (size: number) => {
    setClientsPerPage(size);
    loadGroupedTasks({ ...buildGroupedParams(), clients_per_page: size });
  };
  const handleClientToggle = (clientId: string) => {
    if (selectedClients.includes(clientId)) {
      setSelectedClients(selectedClients.filter(c => c !== clientId));
    } else {
      setSelectedClients([...selectedClients, clientId]);
    }
    setAllClientsSelected(false);
  };
  const handleProjectToggle = (projectId: string) => {
    if (selectedProjects.includes(projectId)) {
      setSelectedProjects(selectedProjects.filter(p => p !== projectId));
    } else {
      setSelectedProjects([...selectedProjects, projectId]);
    }
    setAllProjectsSelected(false);
  };
  const handleTypeToggle = (type: string) => {
    if (selectedTypes.includes(type)) {
      setSelectedTypes(selectedTypes.filter(t => t !== type));
    } else {
      setSelectedTypes([...selectedTypes, type]);
    }
    setAllTypesSelected(false);
  };
  const handleAllClientsToggle = () => {
    setAllClientsSelected(true);
    setSelectedClients([]);
  };
  const handleAllProjectsToggle = () => {
    setAllProjectsSelected(true);
    setSelectedProjects([]);
  };
  const handleAllTypesToggle = () => {
    setAllTypesSelected(true);
    setSelectedTypes([]);
  };
  const applyFilters = () => {
    setShowFilters(false);
    if (view === 'grouped') {
      loadGroupedTasks(buildGroupedParams());
    } else {
      loadTasks({ ...buildParams(), page: 1 });
      setPagination(p => ({ ...p, page: 1 }));
    }
  };
  const clearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTypes([]);
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTypesSelected(true);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.length > 0) count++;
    if (!allProjectsSelected && selectedProjects.length > 0) count++;
    if (!allTypesSelected && selectedTypes.length > 0) count++;
    return count;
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
  const handleViewChange = (newView: 'flat' | 'grouped') => {
    setView(newView);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const taskTypeLabel = (type: string) => {
    if (type === 'review') return 'Review';
    if (type === 'approval') return 'Approval';
    if (type === 'input_required') return 'Input Required';
    return type;
  };
  const startIdx = (pagination.page - 1) * pagination.page_size + 1;
  const endIdx = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const activeFilterCount = getActiveFilterCount();
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="grouped-container">
        {groupedData.clients.map((client: GroupedClient) => (
          <div key={client.client_id} className="client-group">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <svg className="chevron-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" style={{transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)'}}>
                <path d="M4 6L8 10L12 6" stroke="var(--color-primary)" strokeWidth="1.5"/>
              </svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </button>
            {expandedClients.has(client.client_id) && (
              <div className="client-content">
                {client.projects.map((project: GroupedProject) => (
                  <div key={project.project_id} className="project-group">
                    <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                      <svg className="chevron-icon" width="14" height="14" viewBox="0 0 14 14" fill="none" style={{transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)'}}>
                        <path d="M4 5L7 9L10 5" stroke="var(--color-primary)" strokeWidth="1.5"/>
                      </svg>
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </button>
                    {expandedProjects.has(project.project_id) && (
                      <div className="project-content">
                        <div className="task-table-header">
                          <div className="task-col-step">STEP</div>
                          <div className="task-col-type">TASK</div>
                          <div className="task-col-status">STATUS</div>
                          <div className="task-col-action"></div>
                        </div>
                        {project.tasks.map((task: WorklistTask) => (
                          <div key={task.id} className="task-row">
                            <div className="task-col-step">{task.step_name}</div>
                            <div className="task-col-type">
                              <span className={`task-type-dot ${task.task_type}`} />
                              <span>{taskTypeLabel(task.task_type)}</span>
                            </div>
                            <div className="task-col-status">
                              <button className={`status-btn ${task.status === 'completed' ? 'completed' : ''}`} onClick={() => handleStatusToggle(task)} disabled={updating === task.id}>
                                {task.status === 'completed' ? 'Completed' : updating === task.id ? 'Updating...' : 'Mark as Completed'}
                              </button>
                            </div>
                            <div className="task-col-action"></div>
                          </div>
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
  const renderFlatView = () => (
    <div className="table-container">
      <div className="table-header">
        <div className="table-header-cell" onClick={() => handleSort('client_name')} style={{cursor:'pointer'}}>
          Client
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d={sortBy === 'client_name' ? (sortOrder === 'asc' ? "M3 7L6 4L9 7" : "M3 5L6 8L9 5") : "M3 4L6 1L9 4M3 8L6 11L9 8"} stroke="#75787A" strokeWidth="1"/></svg>
        </div>
        <div className="table-header-cell" onClick={() => handleSort('project_name')} style={{cursor:'pointer'}}>
          Project
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d={sortBy === 'project_name' ? (sortOrder === 'asc' ? "M3 7L6 4L9 7" : "M3 5L6 8L9 5") : "M3 4L6 1L9 4M3 8L6 11L9 8"} stroke="#75787A" strokeWidth="1"/></svg>
        </div>
        <div className="table-header-cell" onClick={() => handleSort('step_name')} style={{cursor:'pointer'}}>
          Step
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d={sortBy === 'step_name' ? (sortOrder === 'asc' ? "M3 7L6 4L9 7" : "M3 5L6 8L9 5") : "M3 4L6 1L9 4M3 8L6 11L9 8"} stroke="#75787A" strokeWidth="1"/></svg>
        </div>
        <div className="table-header-cell" onClick={() => handleSort('task_type')} style={{cursor:'pointer'}}>
          Task
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d={sortBy === 'task_type' ? (sortOrder === 'asc' ? "M3 7L6 4L9 7" : "M3 5L6 8L9 5") : "M3 4L6 1L9 4M3 8L6 11L9 8"} stroke="#75787A" strokeWidth="1"/></svg>
        </div>
        <div className="table-header-cell">Status</div>
        <div className="table-header-cell" />
      </div>
      {loading ? (
        [1,2,3,4,5,6,7,8,9,10].map(i => (
          <div key={i} className="table-row">
            <div className="table-cell"><div className="loading-skeleton" style={{width:'80%'}} /></div>
            <div className="table-cell"><div className="loading-skeleton" style={{width:'90%'}} /></div>
            <div className="table-cell"><div className="loading-skeleton" style={{width:'85%'}} /></div>
            <div className="table-cell"><div className="loading-skeleton" style={{width:'60%'}} /></div>
            <div className="table-cell"><div className="loading-skeleton" style={{width:'100px'}} /></div>
            <div className="table-cell" />
          </div>
        ))
      ) : tasks.length === 0 ? (
        <div className="empty-state">No tasks found.</div>
      ) : (
        tasks.map(task => (
          <div key={task.id} className="table-row">
            <div className="table-cell table-cell-client">{task.client_name}</div>
            <div className="table-cell table-cell-muted">{task.project_name}</div>
            <div className="table-cell table-cell-muted">{task.step_name}</div>
            <div className="table-cell">
              <div className="task-type">
                <span className={`task-type-dot ${task.task_type}`} />
                <span>{taskTypeLabel(task.task_type)}</span>
              </div>
            </div>
            <div className="table-cell">
              <button className={`status-btn ${task.status === 'completed' ? 'completed' : ''}`} onClick={() => handleStatusToggle(task)} disabled={updating === task.id}>
                {task.status === 'completed' ? (
                  <>Completed<svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 7L5 10L11 4" stroke="currentColor" strokeWidth="1.5"/></svg></>
                ) : updating === task.id ? 'Updating...' : 'Mark as Completed'}
              </button>
            </div>
            <div className="table-cell" />
          </div>
        ))
      )}
    </div>
  );
  const renderFilterPopover = () => (
    <div className="filter-popover" ref={filterRef}>
      <div className="filter-popover-header">
        <span className="filter-popover-title">Filters</span>
      </div>
      <div className="filter-popover-body">
        <div className="filter-column">
          <div className="filter-column-title">Client</div>
          <label className="filter-option">
            <input type="checkbox" checked={allClientsSelected} onChange={handleAllClientsToggle} />
            <span className="filter-checkbox">
              <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
            </span>
            <span className="filter-option-label">All</span>
          </label>
          {filterOptions.clients.map(c => (
            <label key={c.id} className="filter-option">
              <input type="checkbox" checked={!allClientsSelected && selectedClients.includes(c.id)} onChange={() => handleClientToggle(c.id)} />
              <span className="filter-checkbox">
                <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
              </span>
              <span className="filter-option-label">{c.name}</span>
            </label>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">Project</div>
          <label className="filter-option">
            <input type="checkbox" checked={allProjectsSelected} onChange={handleAllProjectsToggle} />
            <span className="filter-checkbox">
              <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
            </span>
            <span className="filter-option-label">All</span>
          </label>
          {filterOptions.projects.map(p => (
            <label key={p.id} className="filter-option">
              <input type="checkbox" checked={!allProjectsSelected && selectedProjects.includes(p.id)} onChange={() => handleProjectToggle(p.id)} />
              <span className="filter-checkbox">
                <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
              </span>
              <span className="filter-option-label">{p.name}</span>
            </label>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">Task</div>
          <label className="filter-option">
            <input type="checkbox" checked={allTypesSelected} onChange={handleAllTypesToggle} />
            <span className="filter-checkbox">
              <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
            </span>
            <span className="filter-option-label">All</span>
          </label>
          {filterOptions.task_types.map(t => (
            <label key={t} className="filter-option">
              <input type="checkbox" checked={!allTypesSelected && selectedTypes.includes(t)} onChange={() => handleTypeToggle(t)} />
              <span className="filter-checkbox">
                <svg viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2"/></svg>
              </span>
              <span className="filter-option-label">{taskTypeLabel(t)}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="filter-popover-footer">
        <button className="filter-clear-btn" onClick={clearFilters}>Clear All</button>
        <button className="filter-apply-btn" onClick={applyFilters}>
          Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
        </button>
      </div>
    </div>
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="5" stroke="#75787A" strokeWidth="1.5"/><path d="M11 11L14 14" stroke="#75787A" strokeWidth="1.5"/></svg>
          <input className="search-input" type="text" placeholder="Search clients, projects or steps..." value={search} onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-container">
          <button className={`filter-btn ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)}>
            <img src="/icons/filter-2.svg" alt="Filter" style={{width:18,height:18}} />
          </button>
          {showFilters && renderFilterPopover()}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`} onClick={() => handleViewChange('flat')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 4H14M2 8H14M2 12H14" stroke={view === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/></svg>
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`} onClick={() => handleViewChange('grouped')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="11" y="11" width="4" height="4" stroke={view === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/><rect x="1" y="11" width="4" height="4" stroke={view === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/><rect x="6" y="1" width="4" height="4" stroke={view === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/><path d="M3 8V11M8 5V8M13 8V11M3 8H13" stroke={view === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1.5"/></svg>
          </button>
        </div>
      </div>
      {loading && view === 'grouped' ? (
        <div className="grouped-container">
          {[1,2,3].map(i => (
            <div key={i} className="client-group">
              <div className="client-header" style={{cursor:'default'}}>
                <div className="loading-skeleton" style={{width:'150px',height:'21px'}} />
              </div>
            </div>
          ))}
        </div>
      ) : view === 'grouped' ? renderGroupedView() : renderFlatView()}
      {view === 'grouped' && groupedData && (
        <div className="grouped-pagination">
          <span className="grouped-pagination-info">{groupedData.total_tasks} tasks across {groupedData.total_clients} clients</span>
          <div className="grouped-pagination-controls">
            <span>Clients per page</span>
            <select className="pagination-select" value={clientsPerPage} onChange={(e) => handleClientsPerPageChange(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      )}
      {view === 'flat' && !loading && (
        <div className="pagination">
          <div className="pagination-info">
            <span>Showing {startIdx}–{endIdx} of {pagination.total_items} results</span>
            <span>Results per page</span>
            <select className="pagination-select" value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 4L6 8L10 12" stroke="currentColor" strokeWidth="1.5"/></svg>
            </button>
            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
              <button key={p} className={`pagination-btn ${pagination.page === p ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5"/></svg>
            </button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}