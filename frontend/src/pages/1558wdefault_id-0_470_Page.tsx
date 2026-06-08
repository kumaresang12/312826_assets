import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, get_filter_options, toggle_task_completion } from '../api-client';
import type { Task, TaskListParams, TaskGroupedParams, TaskGroupedResponse, FilterOptions, TaskType } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
interface FilterState {
  selectedClients: Set<string>;
  selectedProjects: Set<string>;
  selectedTaskTypes: Set<string>;
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<TaskGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<TaskListParams['sort_by']>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterState>({ selectedClients: new Set(), selectedProjects: new Set(), selectedTaskTypes: new Set() });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({ selectedClients: new Set(), selectedProjects: new Set(), selectedTaskTypes: new Set() });
  const getActiveFilterCount = (): number => {
    let count = 0;
    if (appliedFilters.selectedClients.size > 0 && !appliedFilters.selectedClients.has('all')) count += appliedFilters.selectedClients.size;
    if (appliedFilters.selectedProjects.size > 0 && !appliedFilters.selectedProjects.has('all')) count += appliedFilters.selectedProjects.size;
    if (appliedFilters.selectedTaskTypes.size > 0 && !appliedFilters.selectedTaskTypes.has('all')) count += appliedFilters.selectedTaskTypes.size;
    return count;
  };
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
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
      setGroupedData(res);
      const allClientIds = new Set(res.items.map(c => c.client_id));
      const allProjectIds = new Set(res.items.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const load = async () => {
      try {
        const opts = await get_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  useEffect(() => {
    const clientIds = appliedFilters.selectedClients.has('all') || appliedFilters.selectedClients.size === 0 ? undefined : Array.from(appliedFilters.selectedClients);
    const projectIds = appliedFilters.selectedProjects.has('all') || appliedFilters.selectedProjects.size === 0 ? undefined : Array.from(appliedFilters.selectedProjects);
    const taskTypes = appliedFilters.selectedTaskTypes.has('all') || appliedFilters.selectedTaskTypes.size === 0 ? undefined : Array.from(appliedFilters.selectedTaskTypes);
    if (view === 'flat') {
      loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize, view: 'flat', client_id: clientIds, project_id: projectIds, task_type: taskTypes });
    } else {
      loadGroupedTasks({ search, clients_per_page: clientsPerPage, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
    }
  }, [search, sortBy, sortOrder, page, pageSize, clientsPerPage, view, appliedFilters, loadTasks, loadGroupedTasks]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: string) => {
    const validKeys: TaskListParams['sort_by'][] = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'];
    const sortKey = key as TaskListParams['sort_by'];
    if (!validKeys.includes(sortKey)) return;
    if (sortBy === sortKey) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(sortKey);
      setSortOrder('asc');
    }
    setPage(1);
  };
  const handleToggleComplete = async (task: Task) => {
    setTogglingId(task.id);
    try {
      const updated = await toggle_task_completion(task.id, { is_completed: !task.is_completed });
      if (view === 'flat') {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      } else if (groupedData) {
        const newItems = groupedData.items.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === updated.id ? updated : t)
          }))
        }));
        setGroupedData({ ...groupedData, items: newItems });
      }
      setToast(updated.is_completed ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setTogglingId(null);
    }
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };
  const handleClientsPerPageChange = (newSize: number) => {
    setClientsPerPage(newSize);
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
  const formatTaskType = (type: TaskType): string => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };
  const handleFilterToggle = () => {
    if (!showFilterPanel) {
      setTempFilters({ selectedClients: new Set(appliedFilters.selectedClients), selectedProjects: new Set(appliedFilters.selectedProjects), selectedTaskTypes: new Set(appliedFilters.selectedTaskTypes) });
    }
    setShowFilterPanel(!showFilterPanel);
  };
  const handleFilterCheckbox = (category: 'clients' | 'projects' | 'taskTypes', value: string) => {
    setTempFilters(prev => {
      const key = category === 'clients' ? 'selectedClients' : category === 'projects' ? 'selectedProjects' : 'selectedTaskTypes';
      const newSet = new Set(prev[key]);
      if (value === 'all') {
        if (newSet.has('all')) {
          newSet.clear();
        } else {
          newSet.clear();
          newSet.add('all');
        }
      } else {
        newSet.delete('all');
        if (newSet.has(value)) {
          newSet.delete(value);
        } else {
          newSet.add(value);
        }
      }
      return { ...prev, [key]: newSet };
    });
  };
  const handleClearFilters = () => {
    setTempFilters({ selectedClients: new Set(), selectedProjects: new Set(), selectedTaskTypes: new Set() });
  };
  const handleApplyFilters = () => {
    setAppliedFilters({ selectedClients: new Set(tempFilters.selectedClients), selectedProjects: new Set(tempFilters.selectedProjects), selectedTaskTypes: new Set(tempFilters.selectedTaskTypes) });
    setShowFilterPanel(false);
    setPage(1);
  };
  const getTempFilterCount = (): number => {
    let count = 0;
    if (tempFilters.selectedClients.size > 0 && !tempFilters.selectedClients.has('all')) count += tempFilters.selectedClients.size;
    if (tempFilters.selectedProjects.size > 0 && !tempFilters.selectedProjects.has('all')) count += tempFilters.selectedProjects.size;
    if (tempFilters.selectedTaskTypes.size > 0 && !tempFilters.selectedTaskTypes.has('all')) count += tempFilters.selectedTaskTypes.size;
    return count;
  };
  const columns: Column<Task>[] = [
    { key: 'client_name', header: 'Client', sortable: true },
    { key: 'project_name', header: 'Project', sortable: true },
    { key: 'step_name', header: 'Step', sortable: true },
    {
      key: 'task_type',
      header: 'Task',
      sortable: true,
      render: (value) => (
        <span className="task-type-badge">
          <span className={`task-type-dot ${value}`} />
          <span>{formatTaskType(value as TaskType)}</span>
        </span>
      ),
    },
    {
      key: 'is_completed',
      header: 'Status',
      render: (_, row) => (
        <button
          className={`status-btn ${row.is_completed ? 'completed' : 'pending'}`}
          onClick={() => handleToggleComplete(row)}
          disabled={togglingId === row.id}
        >
          {togglingId === row.id ? '...' : row.is_completed ? 'Completed' : 'Mark as Completed'}
        </button>
      ),
    },
  ];
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const renderGroupedView = () => {
    if (!groupedData) return null;
    if (groupedData.items.length === 0) {
      return (
        <div className="grouped-view-wrap">
          <div className="empty-state">No tasks pending</div>
        </div>
      );
    }
    return (
      <>
        <div className="grouped-view-wrap">
          {groupedData.items.map(client => (
            <div key={client.client_id} className="client-accordion">
              <button className="client-header" onClick={() => toggleClient(client.client_id)}>
                <svg className={`client-chevron ${!expandedClients.has(client.client_id) ? 'collapsed' : ''}`} viewBox="0 0 16 16">
                  <path d="M4 6l4 4 4-4" />
                </svg>
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} {client.project_count === 1 ? 'project' : 'projects'} · {client.task_count} {client.task_count === 1 ? 'task' : 'tasks'}</span>
              </button>
              {expandedClients.has(client.client_id) && (
                <div className="client-content">
                  {client.projects.map(project => (
                    <div key={project.project_id} className="project-accordion">
                      <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                        <svg className={`project-chevron ${!expandedProjects.has(project.project_id) ? 'collapsed' : ''}`} viewBox="0 0 14 14">
                          <path d="M4 5l3 4 3-4" />
                        </svg>
                        <span className="project-name">{project.project_name}</span>
                        <span className="project-meta">{project.step_count} {project.step_count === 1 ? 'step' : 'steps'} · {project.task_count} {project.task_count === 1 ? 'task' : 'tasks'}</span>
                      </button>
                      {expandedProjects.has(project.project_id) && (
                        <>
                          <div className="task-table-header">
                            <span className="task-table-header-cell step">STEP</span>
                            <span className="task-table-header-cell task">TASK</span>
                            <span className="task-table-header-cell status">STATUS</span>
                          </div>
                          <div className="task-list">
                            {project.tasks.map(task => (
                              <div key={task.id} className="task-row">
                                <span className="task-step">{task.step_name}</span>
                                <span className="task-type-cell">
                                  <span className={`task-type-dot ${task.task_type}`} />
                                  <span className="task-type-label">{formatTaskType(task.task_type)}</span>
                                </span>
                                <span className="task-status-cell">
                                  <button
                                    className={`status-btn ${task.is_completed ? 'completed' : 'pending'}`}
                                    onClick={() => handleToggleComplete(task)}
                                    disabled={togglingId === task.id}
                                  >
                                    {togglingId === task.id ? '...' : task.is_completed ? 'Completed' : 'Mark as Completed'}
                                  </button>
                                </span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="grouped-pagination">
          <span className="grouped-pagination-info">{groupedData.total_tasks} tasks across {groupedData.total_clients} clients</span>
          <span className="grouped-pagination-label">Clients per page</span>
          <select
            className="grouped-pagination-select"
            value={clientsPerPage}
            onChange={e => handleClientsPerPageChange(Number(e.target.value))}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </>
    );
  };
  const renderFilterPanel = () => {
    if (!showFilterPanel || !filterOptions) return null;
    const tempCount = getTempFilterCount();
    return (
      <>
        <div className="filter-overlay" onClick={() => setShowFilterPanel(false)} />
        <div className="filter-panel">
          <div className="filter-panel-header">
            <h3 className="filter-panel-title">Filters</h3>
          </div>
          <div className="filter-panel-content">
            <div className="filter-section">
              <div className="filter-section-label">CLIENT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleFilterCheckbox('clients', 'all')}>
                  <span className={`filter-checkbox ${tempFilters.selectedClients.has('all') ? 'checked' : ''}`}>
                    <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                  </span>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.clients.map(client => (
                  <label key={client.id} className="filter-option" onClick={() => handleFilterCheckbox('clients', client.id)}>
                    <span className={`filter-checkbox ${tempFilters.selectedClients.has(client.id) ? 'checked' : ''}`}>
                      <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                    </span>
                    <span className="filter-option-label">{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <div className="filter-section-label">PROJECT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleFilterCheckbox('projects', 'all')}>
                  <span className={`filter-checkbox ${tempFilters.selectedProjects.has('all') ? 'checked' : ''}`}>
                    <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                  </span>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.projects.map(project => (
                  <label key={project.id} className="filter-option" onClick={() => handleFilterCheckbox('projects', project.id)}>
                    <span className={`filter-checkbox ${tempFilters.selectedProjects.has(project.id) ? 'checked' : ''}`}>
                      <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                    </span>
                    <span className="filter-option-label">{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <div className="filter-section-label">TASK</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleFilterCheckbox('taskTypes', 'all')}>
                  <span className={`filter-checkbox ${tempFilters.selectedTaskTypes.has('all') ? 'checked' : ''}`}>
                    <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                  </span>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.task_types.map(type => (
                  <label key={type} className="filter-option" onClick={() => handleFilterCheckbox('taskTypes', type)}>
                    <span className={`filter-checkbox ${tempFilters.selectedTaskTypes.has(type) ? 'checked' : ''}`}>
                      <svg viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" /></svg>
                    </span>
                    <span className="filter-option-label">{formatTaskType(type)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={handleApplyFilters}>
              Apply{tempCount > 0 ? `(${tempCount})` : ''}
            </button>
          </div>
        </div>
      </>
    );
  };
  if (error) {
    return (
      <div className="main-container">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => view === 'flat' ? loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize, view: 'flat' }) : loadGroupedTasks({ search, clients_per_page: clientsPerPage })}>Retry</button>
        </div>
      </div>
    );
  }
  const activeFilterCount = getActiveFilterCount();
  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrap">
          <svg className="search-icon" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            defaultValue={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel || activeFilterCount > 0 ? 'active' : ''}`} aria-label="Filter" onClick={handleFilterToggle}>
          <svg viewBox="0 0 18 18" fill="none">
            <path d="M2 4h14M4 9h10M6 14h6" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => setView('flat')}
            aria-label="Flat view"
          >
            <svg viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`}
            onClick={() => setView('grouped')}
            aria-label="Grouped view"
          >
            <svg viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <rect x="6" y="1" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <rect x="11" y="1" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M3 8v5h10V8" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </button>
        </div>
        {renderFilterPanel()}
      </div>
      {view === 'flat' ? (
        <>
          <DataTable
            data={tasks}
            columns={columns}
            loading={loading}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
            emptyMessage="No tasks pending"
          />
          <div className="pagination">
            <div className="pagination-info">
              <span>Showing {startItem}–{endItem} of {totalItems} results</span>
              <span>Results per page</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={e => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                aria-label="Previous page"
              >
                <svg viewBox="0 0 16 16" fill="none"><path d="M10 4l-4 4 4 4" stroke="currentColor" strokeWidth="1.5"/></svg>
              </button>
              {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                className="pagination-btn"
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
                aria-label="Next page"
              >
                <svg viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5"/></svg>
              </button>
            </div>
          </div>
        </>
      ) : (
        loading ? (
          <div className="grouped-view-wrap">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="client-accordion">
                <div className="client-header" style={{ pointerEvents: 'none' }}>
                  <div className="loading-skeleton" style={{ width: 16, height: 16 }} />
                  <div className="loading-skeleton" style={{ width: 120, height: 21 }} />
                  <div className="loading-skeleton" style={{ width: 100, height: 18 }} />
                </div>
              </div>
            ))}
          </div>
        ) : renderGroupedView()
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}