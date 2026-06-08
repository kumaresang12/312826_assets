import { useState, useEffect, useCallback } from 'react';
import type { Task, TaskListParams, TaskGroupedParams, TaskFilterOptions, Pagination, ClientTaskGroup } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
import { get_tasks, get_tasks_grouped, get_task_filter_options, update_task_status } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
type ViewMode = 'list' | 'grouped';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<{ clients: ClientTaskGroup[]; total_tasks: number; total_clients: number } | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions>({ clients: [], projects: [], task_types: [] });
  const [search, setSearch] = useState('');
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [tempClients, setTempClients] = useState<string[]>([]);
  const [tempProjects, setTempProjects] = useState<string[]>([]);
  const [tempTypes, setTempTypes] = useState<string[]>([]);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: TaskGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped(params);
      setGroupedData({ clients: res.clients, total_tasks: res.total_tasks, total_clients: res.total_clients });
      setPagination(res.pagination);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const buildParams = useCallback((): TaskListParams => ({
    search: search || undefined,
    client: selectedClients.length > 0 ? selectedClients : undefined,
    project: selectedProjects.length > 0 ? selectedProjects : undefined,
    task_type: selectedTypes.length > 0 ? selectedTypes : undefined,
    sort_by: sortBy,
    order: sortOrder,
    page,
    page_size: pageSize
  }), [search, selectedClients, selectedProjects, selectedTypes, sortBy, sortOrder, page, pageSize]);
  const buildGroupedParams = useCallback((): TaskGroupedParams => ({
    search: search || undefined,
    client: selectedClients.length > 0 ? selectedClients : undefined,
    project: selectedProjects.length > 0 ? selectedProjects : undefined,
    task_type: selectedTypes.length > 0 ? selectedTypes : undefined,
    page,
    page_size: pageSize
  }), [search, selectedClients, selectedProjects, selectedTypes, page, pageSize]);
  useEffect(() => {
    if (viewMode === 'list') {
      loadTasks(buildParams());
    } else {
      loadGroupedTasks(buildGroupedParams());
    }
  }, [viewMode, selectedClients, selectedProjects, selectedTypes, sortBy, sortOrder, page, pageSize, loadTasks, loadGroupedTasks, buildParams, buildGroupedParams]);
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
      if (viewMode === 'list') {
        loadTasks({ ...buildParams(), search: value || undefined, page: 1 });
      } else {
        loadGroupedTasks({ ...buildGroupedParams(), search: value || undefined, page: 1 });
      }
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: keyof Task) => {
    const validFields: SortField[] = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'];
    if (!validFields.includes(field as SortField)) return;
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(field as SortField);
    setSortOrder(newOrder);
  };
  const handleToggleStatus = async (task: Task) => {
    setUpdatingTask(task.id);
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'list') {
        setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      } else if (groupedData) {
        setGroupedData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            clients: prev.clients.map(client => ({
              ...client,
              projects: client.projects.map(project => ({
                ...project,
                tasks: project.tasks.map(t => t.id === task.id ? updated : t)
              }))
            }))
          };
        });
      }
      setToast(`Task marked as ${newStatus}`);
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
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
  const getTaskTypeClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const openFilterPanel = () => {
    setTempClients([...selectedClients]);
    setTempProjects([...selectedProjects]);
    setTempTypes([...selectedTypes]);
    setShowFilterPanel(true);
  };
  const closeFilterPanel = () => {
    setShowFilterPanel(false);
  };
  const handleTempClientToggle = (clientName: string) => {
    setTempClients(prev => prev.includes(clientName) ? prev.filter(c => c !== clientName) : [...prev, clientName]);
  };
  const handleTempProjectToggle = (projectName: string) => {
    setTempProjects(prev => prev.includes(projectName) ? prev.filter(p => p !== projectName) : [...prev, projectName]);
  };
  const handleTempTypeToggle = (type: string) => {
    setTempTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };
  const handleClearFilters = () => {
    setTempClients([]);
    setTempProjects([]);
    setTempTypes([]);
  };
  const handleApplyFilters = () => {
    setSelectedClients(tempClients);
    setSelectedProjects(tempProjects);
    setSelectedTypes(tempTypes);
    setPage(1);
    setShowFilterPanel(false);
  };
  const activeFilterCount = selectedClients.length + selectedProjects.length + selectedTypes.length;
  const tempFilterCount = tempClients.length + tempProjects.length + tempTypes.length;
  const columns: Column<Task>[] = [
    { key: 'client_name', header: 'Client', className: 'col-client', sortable: true, render: (v) => <span className="cell-client">{String(v)}</span> },
    { key: 'project_name', header: 'Project', className: 'col-project', sortable: true },
    { key: 'step_name', header: 'Step', className: 'col-step', sortable: true },
    { key: 'task_type', header: 'Task', className: 'col-task', sortable: true, render: (v, row) => (
      <span className="task-type">
        <span className={`task-dot ${getTaskTypeClass(row.task_type)}`} />
        <span>{String(v)}</span>
      </span>
    )},
    { key: 'status', header: 'Status', className: 'col-status', render: (_, row) => (
      <button
        className={`status-btn ${row.status}`}
        onClick={() => handleToggleStatus(row)}
        disabled={updatingTask === row.id}
      >
        {row.status === 'completed' ? 'Completed' : (updatingTask === row.id ? 'Updating...' : 'Mark as Completed')}
      </button>
    )}
  ];
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const pageNumbers = [];
  for (let i = 1; i <= Math.min(pagination.total_pages, 5); i++) {
    pageNumbers.push(i);
  }
  const renderGroupedView = () => {
    if (loading) {
      return (
        <div className="grouped-container">
          {[1, 2, 3].map(i => (
            <div key={i} className="client-accordion skeleton-row">
              <div className="client-header"><div className="skeleton-cell" style={{ width: 150 }} /></div>
            </div>
          ))}
        </div>
      );
    }
    if (!groupedData || groupedData.clients.length === 0) {
      return <div className="grouped-container"><div className="empty-state">No tasks found</div></div>;
    }
    return (
      <div className="grouped-container">
        {groupedData.clients.map(client => (
          <div key={client.client_id} className="client-accordion">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <svg className={`chevron-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`} viewBox="0 0 16 16">
                <path d="M4 6L8 10L12 6" stroke="currentColor" fill="none" strokeWidth="1.5"/>
              </svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
            </button>
            {expandedClients.has(client.client_id) && (
              <div className="client-content">
                {client.projects.map(project => (
                  <div key={project.project_id} className="project-accordion">
                    <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                      <svg className={`chevron-icon small ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`} viewBox="0 0 14 14">
                        <path d="M4 5L7 9L10 5" stroke="currentColor" fill="none" strokeWidth="1.5"/>
                      </svg>
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                    </button>
                    {expandedProjects.has(project.project_id) && (
                      <div className="project-content">
                        <div className="task-table-header">
                          <span className="task-col-step">STEP</span>
                          <span className="task-col-type">TASK</span>
                          <span className="task-col-status">STATUS</span>
                          <span className="task-col-action"></span>
                        </div>
                        {project.tasks.map(task => (
                          <div key={task.id} className="task-row">
                            <span className="task-col-step">{task.step_name}</span>
                            <span className="task-col-type">
                              <span className={`task-dot ${getTaskTypeClass(task.task_type)}`} />
                              <span>{task.task_type}</span>
                            </span>
                            <span className="task-col-status">
                              <button
                                className={`status-btn ${task.status}`}
                                onClick={() => handleToggleStatus(task)}
                                disabled={updatingTask === task.id}
                              >
                                {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                              </button>
                            </span>
                            <span className="task-col-action">
                              <button className="task-action-btn" title="Open task">
                                <svg viewBox="0 0 16 16"><path d="M3 8H13M9 4L13 8L9 12" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg>
                              </button>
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
        ))}
      </div>
    );
  };
  if (error) {
    return (
      <div className="main-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => viewMode === 'list' ? loadTasks(buildParams()) : loadGroupedTasks(buildGroupedParams())}>Retry</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="main-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-bar">
          <div className="search-input-wrap">
            <svg className="search-icon" viewBox="0 0 16 16">
              <circle cx="7" cy="7" r="5" strokeWidth="1"/>
              <path d="M11 11L14 14" strokeWidth="1"/>
            </svg>
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={e => handleSearchChange(e.target.value)}
            />
          </div>
          <button className={`filter-btn ${showFilterPanel || activeFilterCount > 0 ? 'active' : ''}`} title="Filters" onClick={openFilterPanel}>
            <svg viewBox="0 0 18 18" stroke="currentColor" fill="none" strokeWidth="1.5">
              <path d="M2 4H16M4 9H14M6 14H12"/>
            </svg>
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('list')}
              title="List view"
            >
              <svg viewBox="0 0 16 16">
                <path d="M2 4H14M2 8H14M2 12H14" strokeWidth="1.5"/>
              </svg>
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('grouped')}
              title="Grouped view"
            >
              <svg viewBox="0 0 16 16">
                <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" fill="none"/>
                <rect x="10" y="1" width="5" height="5" rx="1" stroke="currentColor" fill="none"/>
                <rect x="1" y="10" width="5" height="5" rx="1" stroke="currentColor" fill="none"/>
                <rect x="10" y="10" width="5" height="5" rx="1" stroke="currentColor" fill="none"/>
              </svg>
            </button>
          </div>
          {showFilterPanel && (
            <>
              <div className="filter-backdrop" onClick={closeFilterPanel} />
              <div className="filter-panel">
                <div className="filter-panel-header">Filters</div>
                <div className="filter-panel-body">
                  <div className="filter-column">
                    <div className="filter-column-label">CLIENT</div>
                    <label className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempClients.length === 0}
                        onChange={() => setTempClients([])}
                      />
                      <span className="filter-option-label">All</span>
                    </label>
                    {filterOptions.clients.map(client => (
                      <label key={client.id} className="filter-option">
                        <input
                          type="checkbox"
                          checked={tempClients.includes(client.name)}
                          onChange={() => handleTempClientToggle(client.name)}
                        />
                        <span className="filter-option-label">{client.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-label">PROJECT</div>
                    <label className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempProjects.length === 0}
                        onChange={() => setTempProjects([])}
                      />
                      <span className="filter-option-label">All</span>
                    </label>
                    {filterOptions.projects.map(project => (
                      <label key={project.id} className="filter-option">
                        <input
                          type="checkbox"
                          checked={tempProjects.includes(project.name)}
                          onChange={() => handleTempProjectToggle(project.name)}
                        />
                        <span className="filter-option-label">{project.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-label">TASK</div>
                    <label className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempTypes.length === 0}
                        onChange={() => setTempTypes([])}
                      />
                      <span className="filter-option-label">All</span>
                    </label>
                    {TASK_TYPE_OPTIONS.map(type => (
                      <label key={type} className="filter-option">
                        <input
                          type="checkbox"
                          checked={tempTypes.includes(type)}
                          onChange={() => handleTempTypeToggle(type)}
                        />
                        <span className="filter-option-label">{type}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-panel-footer">
                  <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                  <button className="filter-apply-btn" onClick={handleApplyFilters}>
                    Apply{tempFilterCount > 0 ? `(${tempFilterCount})` : ''}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        {viewMode === 'list' ? (
          <>
            <DataTable<Task>
              data={tasks}
              columns={columns}
              loading={loading}
              onSort={handleSort}
              sortBy={sortBy}
              sortOrder={sortOrder}
              rowKey={row => row.id}
              renderActions={row => (
                <button className="action-btn" title="Open task" style={{ opacity: 0 }}>
                  <svg viewBox="0 0 16 16">
                    <path d="M3 8H13M9 4L13 8L9 12" strokeWidth="1.5"/>
                  </svg>
                </button>
              )}
            />
            <div className="pagination-container">
              <div className="pagination-info">
                <span className="pagination-text">
                  Showing {startItem}–{endItem} of {pagination.total_items} results
                </span>
                <div className="page-size-select">
                  <span className="pagination-text">Results per page</span>
                  <select value={pageSize} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              <div className="pagination-controls">
                <button className="page-btn nav" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>
                  <svg viewBox="0 0 16 16"><path d="M10 4L6 8L10 12" strokeWidth="1.5" fill="none"/></svg>
                </button>
                {pageNumbers.map(n => (
                  <button key={n} className={`page-btn number ${page === n ? 'active' : ''}`} onClick={() => handlePageChange(n)}>{n}</button>
                ))}
                <button className="page-btn nav" disabled={page === pagination.total_pages} onClick={() => handlePageChange(page + 1)}>
                  <svg viewBox="0 0 16 16"><path d="M6 4L10 8L6 12" strokeWidth="1.5" fill="none"/></svg>
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            {renderGroupedView()}
            <div className="pagination-container">
              <div className="pagination-info">
                <span className="pagination-text">
                  {groupedData ? `${groupedData.total_tasks} tasks across ${groupedData.total_clients} clients` : ''}
                </span>
                <div className="page-size-select">
                  <span className="pagination-text">Clients per page</span>
                  <select value={pageSize} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <footer className="page-footer">
        <span className="page-footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}