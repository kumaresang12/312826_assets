import { useState, useEffect, useCallback, useRef } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, get_tasks_grouped, update_task_status, get_filter_options } from '../api-client';
import type { TaskResponse, TaskListParams, FilterOptionsResponse, TaskStatus, GroupedTasksResponse, GroupedTasksParams } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [search, setSearch] = useState('');
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTypesSelected, setAllTypesSelected] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const filterBtnRef = useRef<HTMLDivElement>(null);

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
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
      const response = await get_tasks_grouped(params);
      setGroupedData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set(response.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    if (viewMode === 'list') {
      loadTasks(filters);
    } else {
      const groupedParams: GroupedTasksParams = {
        search: filters.search,
        client_id: filters.client_id,
        project_id: filters.project_id,
        task_type: filters.task_type,
      };
      loadGroupedTasks(groupedParams);
    }
  }, [viewMode, filters, loadTasks, loadGroupedTasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (viewMode === 'list') {
        loadTasks(filters);
      } else {
        const groupedParams: GroupedTasksParams = {
          search: filters.search,
          client_id: filters.client_id,
          project_id: filters.project_id,
          task_type: filters.task_type,
        };
        loadGroupedTasks(groupedParams);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [viewMode, filters, loadTasks, loadGroupedTasks]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    const sortMap: Record<string, string> = {
      client_name: 'client_name',
      project_name: 'project_name',
      step_name: 'step_name',
      task_type: 'task_type',
    };
    const sortKey = sortMap[key] || 'assigned_at';
    setFilters((prev) => ({
      ...prev,
      sort_by: sortKey,
      order: prev.sort_by === sortKey && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handlePageSizeChange = (size: number) => {
    setFilters((prev) => ({ ...prev, page_size: size, page: 1 }));
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'list') {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)));
      } else if (groupedData) {
        const updatedClients = groupedData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setGroupedData({ ...groupedData, clients: updatedClients });
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.length > 0) count++;
    if (!allProjectsSelected && selectedProjects.length > 0) count++;
    if (!allTypesSelected && selectedTypes.length > 0) count++;
    return count;
  };

  const handleApplyFilters = () => {
    setFilters((prev) => ({
      ...prev,
      client_id: allClientsSelected ? undefined : (selectedClients.length > 0 ? selectedClients : undefined),
      project_id: allProjectsSelected ? undefined : (selectedProjects.length > 0 ? selectedProjects : undefined),
      task_type: allTypesSelected ? undefined : (selectedTypes.length > 0 ? selectedTypes : undefined),
      page: 1,
    }));
    setShowFilters(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTypes([]);
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTypesSelected(true);
  };

  const toggleAllClients = () => {
    if (allClientsSelected) {
      setAllClientsSelected(false);
      setSelectedClients([]);
    } else {
      setAllClientsSelected(true);
      setSelectedClients([]);
    }
  };

  const toggleAllProjects = () => {
    if (allProjectsSelected) {
      setAllProjectsSelected(false);
      setSelectedProjects([]);
    } else {
      setAllProjectsSelected(true);
      setSelectedProjects([]);
    }
  };

  const toggleAllTypes = () => {
    if (allTypesSelected) {
      setAllTypesSelected(false);
      setSelectedTypes([]);
    } else {
      setAllTypesSelected(true);
      setSelectedTypes([]);
    }
  };

  const toggleClientFilter = (id: string) => {
    setAllClientsSelected(false);
    setSelectedClients((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);
  };

  const toggleProjectFilter = (id: string) => {
    setAllProjectsSelected(false);
    setSelectedProjects((prev) => prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]);
  };

  const toggleTypeFilter = (type: string) => {
    setAllTypesSelected(false);
    setSelectedTypes((prev) => prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]);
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client', render: (val) => <span className="cell-client">{String(val)}</span>, width: '20%' },
    { key: 'project_name', header: 'Project', width: '20%' },
    { key: 'step_name', header: 'Step', width: '18%' },
    { key: 'task_type', header: 'Task', render: (val) => (
        <div className="task-type-cell">
          <span className={`task-type-dot ${getTaskTypeClass(String(val))}`} />
          <span className="task-type-text">{String(val)}</span>
        </div>
      ), width: '17%' },
    { key: 'status', header: 'Status', sortable: false, render: (_, row) => (
        <button className={`status-btn ${row.status}`} onClick={() => handleStatusToggle(row)} disabled={updatingTask === row.id}>
          {row.status === 'completed' ? (
            <>
              Completed
              <svg className="status-check-icon" viewBox="0 0 13 13"><path d="M2 7l3 3 6-6" fill="none" strokeWidth="1.5"/></svg>
            </>
          ) : (updatingTask === row.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      ), width: '15%' },
  ];

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  const renderGroupedView = () => {
    if (!groupedData) return null;
    const displayedClients = groupedData.clients.slice(0, clientsPerPage);
    return (
      <div className="grouped-view-wrapper">
        {displayedClients.map((client) => (
          <div key={client.client_id} className="client-group">
            <div className="client-header" onClick={() => toggleClientExpand(client.client_id)}>
              <svg className={`chevron-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`} viewBox="0 0 16 16" width="16" height="16">
                <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
            </div>
            {expandedClients.has(client.client_id) && (
              <div className="client-projects">
                {client.projects.map((project) => (
                  <div key={project.project_id} className="project-group">
                    <div className="project-header" onClick={() => toggleProjectExpand(project.project_id)}>
                      <svg className={`chevron-icon small ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`} viewBox="0 0 14 14" width="14" height="14">
                        <path d="M4 5l3 4 3-4" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                      </svg>
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <div className="project-tasks">
                        <div className="task-table-header">
                          <div className="task-col-step">STEP</div>
                          <div className="task-col-type">TASK</div>
                          <div className="task-col-status">STATUS</div>
                        </div>
                        {project.tasks.map((task) => (
                          <div key={task.id} className="task-row">
                            <div className="task-col-step">{task.step_name}</div>
                            <div className="task-col-type">
                              <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`}></span>
                              <span>{task.task_type}</span>
                            </div>
                            <div className="task-col-status">
                              <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingTask === task.id}>
                                {task.status === 'completed' ? (
                                  <>
                                    Completed
                                    <svg className="status-check-icon" viewBox="0 0 13 13"><path d="M2 7l3 3 6-6" fill="none" strokeWidth="1.5"/></svg>
                                  </>
                                ) : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                              </button>
                            </div>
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

  const activeFilterCount = getActiveFilterCount();

  if (error) {
    return (
      <div className="page-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => viewMode === 'list' ? loadTasks(filters) : loadGroupedTasks({})}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-inner">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-toolbar">
        <div className="search-input-wrapper">
          <svg className="search-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="5" fill="none" strokeWidth="1" /><path d="M11 11l4 4" fill="none" strokeWidth="1" /></svg>
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-btn-wrapper" ref={filterBtnRef}>
          <button className={`toolbar-btn ${showFilters ? 'active' : ''}`} onClick={() => setShowFilters(!showFilters)} title="Filter">
            <svg viewBox="0 0 18 18"><path d="M2 4h14M4 9h10M6 14h6" fill="none" strokeWidth="1.5" /></svg>
          </button>
          {showFilters && (
            <>
              <div className="filter-dropdown-overlay" onClick={() => setShowFilters(false)} />
              <div className="filter-dropdown">
                <div className="filter-dropdown-header">
                  <span className="filter-dropdown-title">Filters</span>
                </div>
                {filterOptions && (
                  <div className="filter-dropdown-grid">
                    <div className="filter-dropdown-section">
                      <div className="filter-dropdown-section-title">CLIENT</div>
                      <div className="filter-dropdown-options">
                        <label className="filter-checkbox-label">
                          <input type="checkbox" checked={allClientsSelected} onChange={toggleAllClients} />
                          <span>All</span>
                        </label>
                        {filterOptions.clients.map((c) => (
                          <label key={c.id} className="filter-checkbox-label">
                            <input type="checkbox" checked={!allClientsSelected && selectedClients.includes(c.id)} onChange={() => toggleClientFilter(c.id)} />
                            <span>{c.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="filter-dropdown-section">
                      <div className="filter-dropdown-section-title">PROJECT</div>
                      <div className="filter-dropdown-options">
                        <label className="filter-checkbox-label">
                          <input type="checkbox" checked={allProjectsSelected} onChange={toggleAllProjects} />
                          <span>All</span>
                        </label>
                        {filterOptions.projects.map((p) => (
                          <label key={p.id} className="filter-checkbox-label">
                            <input type="checkbox" checked={!allProjectsSelected && selectedProjects.includes(p.id)} onChange={() => toggleProjectFilter(p.id)} />
                            <span>{p.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="filter-dropdown-section">
                      <div className="filter-dropdown-section-title">TASK</div>
                      <div className="filter-dropdown-options">
                        <label className="filter-checkbox-label">
                          <input type="checkbox" checked={allTypesSelected} onChange={toggleAllTypes} />
                          <span>All</span>
                        </label>
                        {filterOptions.task_types.map((t) => (
                          <label key={t} className="filter-checkbox-label">
                            <input type="checkbox" checked={!allTypesSelected && selectedTypes.includes(t)} onChange={() => toggleTypeFilter(t)} />
                            <span>{t}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="filter-dropdown-footer">
                  <button onClick={handleClearFilters} className="filter-clear-btn">Clear All</button>
                  <button onClick={handleApplyFilters} className="filter-apply-btn">
                    Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')} title="List view">
            <svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" fill="none" strokeWidth="1.5" /></svg>
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')} title="Grouped view">
            <svg viewBox="0 0 16 16"><rect x="1" y="1" width="6" height="6" rx="1" fill="none" strokeWidth="1" /><rect x="9" y="1" width="6" height="6" rx="1" fill="none" strokeWidth="1" /><rect x="1" y="9" width="6" height="6" rx="1" fill="none" strokeWidth="1" /><rect x="9" y="9" width="6" height="6" rx="1" fill="none" strokeWidth="1" /></svg>
          </button>
        </div>
      </div>
      {loading ? (
        <div className="data-table-wrapper">
          <div className="loading-skeleton" style={{ height: '400px', width: '100%' }} />
        </div>
      ) : viewMode === 'list' ? (
        <>
          <DataTable<TaskResponse> data={tasks} columns={columns} sortBy={filters.sort_by} sortOrder={filters.order as 'asc' | 'desc'} onSort={handleSort} loading={false} emptyMessage="No tasks pending" />
          <div className="pagination-wrapper">
            <div className="pagination-info">
              <span className="pagination-text">Showing {pagination.total_items > 0 ? startItem : 0}–{endItem} of {pagination.total_items} results</span>
              <div className="page-size-select">
                <span className="pagination-text">Results per page</span>
                <select className="page-size-dropdown" value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={pagination.page === 1} onClick={() => handlePageChange(pagination.page - 1)}>
                <svg viewBox="0 0 16 16"><path d="M10 4l-4 4 4 4" fill="none" strokeWidth="1.5" /></svg>
              </button>
              {[...Array(Math.min(pagination.total_pages, 5))].map((_, i) => {
                const pageNum = i + 1;
                return <button key={pageNum} className={`page-btn ${pagination.page === pageNum ? 'active' : ''}`} onClick={() => handlePageChange(pageNum)}>{pageNum}</button>;
              })}
              <button className="page-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
                <svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4" fill="none" strokeWidth="1.5" /></svg>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          {renderGroupedView()}
          {groupedData && (
            <div className="grouped-pagination">
              <div className="grouped-pagination-info">
                <span className="pagination-text">{groupedData.total_tasks} tasks across {groupedData.total_clients} clients</span>
                <div className="page-size-select">
                  <span className="pagination-text">Clients per page</span>
                  <select className="page-size-dropdown" value={clientsPerPage} onChange={(e) => setClientsPerPage(Number(e.target.value))}>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}