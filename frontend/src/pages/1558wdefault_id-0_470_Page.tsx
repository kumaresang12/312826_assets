import { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks, get_worklist_grouped, update_task_status, get_worklist_filter_options } from '../api-client';
import type { TaskResponse, WorklistTasksParams, WorklistGroupedParams, TaskStatus, TaskType, GroupedClient, FilterOption } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [updating, setUpdating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<{ clients: FilterOption[]; projects: FilterOption[]; task_types: TaskType[] }>({ clients: [], projects: [], task_types: [] });
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<TaskType>>(new Set());
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set());
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set());
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<Set<TaskType>>(new Set());
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const opts = await get_worklist_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error('Failed to load filter options', e); }
    };
    loadFilterOptions();
  }, []);
  const loadTasks = useCallback(async (params: WorklistTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks(params);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_grouped(params);
      setGroupedData(res.clients);
      setTotalItems(res.total_tasks);
      setTotalClients(res.total_clients);
      setTotalPages(res.pagination.total_pages);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
      setGroupedData([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const clientIds = Array.from(selectedClients);
    const projectIds = Array.from(selectedProjects);
    const taskTypes = Array.from(selectedTaskTypes);
    if (view === 'flat') {
      loadTasks({
        search,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize,
        view,
        client_id: clientIds.length > 0 ? clientIds : undefined,
        project_id: projectIds.length > 0 ? projectIds : undefined,
        task_type: taskTypes.length > 0 ? taskTypes : undefined
      });
    } else {
      loadGroupedTasks({
        search,
        clients_page: page,
        clients_per_page: clientsPerPage,
        client_id: clientIds.length > 0 ? clientIds : undefined,
        project_id: projectIds.length > 0 ? projectIds : undefined,
        task_type: taskTypes.length > 0 ? taskTypes : undefined
      });
    }
  }, [loadTasks, loadGroupedTasks, sortBy, sortOrder, page, pageSize, clientsPerPage, view, search, selectedClients, selectedProjects, selectedTaskTypes]);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounce(timer);
  };
  const handleSort = (field: SortField) => {
    if (field === sortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };
  const handleStatusToggle = async (taskId: string, currentStatus: TaskStatus) => {
    if (updating) return;
    setUpdating(taskId);
    const newStatus: TaskStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    try {
      await update_task_status(taskId, { status: newStatus });
      if (view === 'flat') {
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      } else {
        setGroupedData(prev => prev.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task => task.task_id === taskId ? { ...task, status: newStatus } : task)
          }))
        })));
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(null);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };
  const handleClientsPerPageChange = (newSize: number) => {
    setClientsPerPage(newSize);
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
  const getTaskIndicatorClass = (taskType: string) => {
    if (taskType === 'Review') return 'review';
    if (taskType === 'Approval') return 'approval';
    return 'input-required';
  };
  const openFilterPanel = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedTaskTypes(new Set(selectedTaskTypes));
    setShowFilterPanel(true);
  };
  const closeFilterPanel = () => {
    setShowFilterPanel(false);
  };
  const toggleTempClient = (clientId: string) => {
    setTempSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleTempProject = (projectId: string) => {
    setTempSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const toggleTempTaskType = (taskType: TaskType) => {
    setTempSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
  };
  const isAllClientsSelected = tempSelectedClients.size === 0;
  const isAllProjectsSelected = tempSelectedProjects.size === 0;
  const isAllTaskTypesSelected = tempSelectedTaskTypes.size === 0;
  const toggleAllClients = () => {
    if (isAllClientsSelected) return;
    setTempSelectedClients(new Set());
  };
  const toggleAllProjects = () => {
    if (isAllProjectsSelected) return;
    setTempSelectedProjects(new Set());
  };
  const toggleAllTaskTypes = () => {
    if (isAllTaskTypesSelected) return;
    setTempSelectedTaskTypes(new Set());
  };
  const clearAllFilters = () => {
    setTempSelectedClients(new Set());
    setTempSelectedProjects(new Set());
    setTempSelectedTaskTypes(new Set());
  };
  const applyFilters = () => {
    setSelectedClients(new Set(tempSelectedClients));
    setSelectedProjects(new Set(tempSelectedProjects));
    setSelectedTaskTypes(new Set(tempSelectedTaskTypes));
    setPage(1);
    setShowFilterPanel(false);
  };
  const activeFilterCount = tempSelectedClients.size + tempSelectedProjects.size + tempSelectedTaskTypes.size;
  const appliedFilterCount = selectedClients.size + selectedProjects.size + selectedTaskTypes.size;
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const renderGroupedView = () => {
    if (loading) {
      return (
        <div className="grouped-loading">
          {[1, 2, 3].map(i => (
            <div key={i} className="skeleton-group">
              <div className="skeleton skeleton-client-row" />
              <div className="skeleton skeleton-project-row" />
              <div className="skeleton skeleton-task-row" />
              <div className="skeleton skeleton-task-row" />
            </div>
          ))}
        </div>
      );
    }
    if (error) {
      return (
        <div className="empty-state">
          <span className="empty-state-text">Unable to load tasks. Please try again.</span>
          <button onClick={() => loadGroupedTasks({ search, clients_page: page, clients_per_page: clientsPerPage })} className="retry-btn">Retry</button>
        </div>
      );
    }
    if (groupedData.length === 0) {
      return (
        <div className="empty-state">
          <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
        </div>
      );
    }
    return (
      <div className="grouped-container">
        {groupedData.map(client => (
          <div key={client.client_id} className="client-group">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <img src="/icons/svg-51.svg" alt="expand" style={{ width: 16, height: 16, transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </button>
            {expandedClients.has(client.client_id) && client.projects.map(project => (
              <div key={project.project_id} className="project-group">
                <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                  <img src="/icons/svg-52.svg" alt="expand" style={{ width: 14, height: 14, transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                  <span className="project-name">{project.project_name}</span>
                  <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                </button>
                {expandedProjects.has(project.project_id) && (
                  <>
                    <div className="grouped-table-header">
                      <span className="grouped-col-step">STEP</span>
                      <span className="grouped-col-task">TASK</span>
                      <span className="grouped-col-status">STATUS</span>
                      <span className="grouped-col-action" />
                    </div>
                    {project.tasks.map(task => (
                      <div key={task.task_id} className="grouped-task-row">
                        <span className="grouped-col-step task-step-name">{task.step_name}</span>
                        <div className="grouped-col-task task-type-cell">
                          <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                          <span className="task-type-text">{task.task_type}</span>
                        </div>
                        <div className="grouped-col-status">
                          <button
                            className={`status-btn ${task.status}`}
                            onClick={() => handleStatusToggle(task.task_id, task.status)}
                            disabled={updating === task.task_id}
                          >
                            {task.status === 'completed' ? 'Completed' : (updating === task.task_id ? 'Updating...' : 'Mark as Completed')}
                          </button>
                        </div>
                        <div className="grouped-col-action" />
                      </div>
                    ))}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-container">
          <img src="/icons/svg-48.svg" alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-btn-wrapper">
          <button className={`filter-btn${appliedFilterCount > 0 ? ' active' : ''}`} onClick={openFilterPanel}>
            <img src="/icons/svg-1.svg" alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          {showFilterPanel && (
            <>
              <div className="filter-overlay" onClick={closeFilterPanel} />
              <div className="filter-panel">
                <div className="filter-panel-header">
                  <span className="filter-panel-title">Filters</span>
                </div>
                <div className="filter-panel-body">
                  <div className="filter-column">
                    <span className="filter-column-title">CLIENT</span>
                    <label className="filter-checkbox">
                      <input type="checkbox" checked={isAllClientsSelected} onChange={toggleAllClients} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {filterOptions.clients.map(c => (
                      <label key={c.id} className="filter-checkbox">
                        <input type="checkbox" checked={tempSelectedClients.has(c.id)} onChange={() => toggleTempClient(c.id)} />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{c.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="filter-column">
                    <span className="filter-column-title">PROJECT</span>
                    <label className="filter-checkbox">
                      <input type="checkbox" checked={isAllProjectsSelected} onChange={toggleAllProjects} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {filterOptions.projects.map(p => (
                      <label key={p.id} className="filter-checkbox">
                        <input type="checkbox" checked={tempSelectedProjects.has(p.id)} onChange={() => toggleTempProject(p.id)} />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{p.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="filter-column">
                    <span className="filter-column-title">TASK</span>
                    <label className="filter-checkbox">
                      <input type="checkbox" checked={isAllTaskTypesSelected} onChange={toggleAllTaskTypes} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {filterOptions.task_types.map(t => (
                      <label key={t} className="filter-checkbox">
                        <input type="checkbox" checked={tempSelectedTaskTypes.has(t)} onChange={() => toggleTempTaskType(t)} />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-checkbox-label">{t}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-panel-footer">
                  <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
                  <button className="filter-apply-btn" onClick={applyFilters}>
                    Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className={`view-btn${view === 'flat' ? ' active' : ''}`} onClick={() => setView('flat')}>
            <img src="/icons/svg-49.svg" alt="list" />
          </button>
          <div className="view-divider" />
          <button className={`view-btn${view === 'grouped' ? ' active' : ''}`} onClick={() => setView('grouped')}>
            <img src="/icons/svg-50.svg" alt="group" />
          </button>
        </div>
      </div>
      {view === 'flat' ? (
        <>
          <div className="data-table-container">
            <div className="table-header">
              <button className="table-header-cell" onClick={() => handleSort('client_name')}>
                <span className="table-header-text">Client</span>
                <img src="/icons/svg-3.svg" alt="sort" className="sort-icon" />
              </button>
              <button className="table-header-cell" onClick={() => handleSort('project_name')}>
                <span className="table-header-text">Project</span>
                <img src="/icons/svg-3.svg" alt="sort" className="sort-icon" />
              </button>
              <button className="table-header-cell" onClick={() => handleSort('step_name')}>
                <span className="table-header-text">Step</span>
                <img src="/icons/svg-3.svg" alt="sort" className="sort-icon" />
              </button>
              <button className="table-header-cell" onClick={() => handleSort('task_type')}>
                <span className="table-header-text">Task</span>
                <img src="/icons/svg-3.svg" alt="sort" className="sort-icon" />
              </button>
              <div className="table-header-cell" style={{ cursor: 'default' }}>
                <span className="table-header-text">Status</span>
              </div>
              <div className="table-header-cell" style={{ width: 40 }} />
            </div>
            {loading ? (
              <div className="table-body">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                  <div key={i} className="skeleton-row">
                    <div className="skeleton skeleton-cell" />
                    <div className="skeleton skeleton-cell" />
                    <div className="skeleton skeleton-cell" />
                    <div className="skeleton skeleton-cell" />
                    <div className="skeleton skeleton-cell" />
                    <div className="skeleton skeleton-cell" style={{ width: 40 }} />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="empty-state">
                <span className="empty-state-text">Unable to load tasks. Please try again.</span>
                <button onClick={() => loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize, view })} className="retry-btn">Retry</button>
              </div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
              </div>
            ) : (
              <div className="table-body">
                {tasks.map(task => (
                  <div key={task.id} className="table-row">
                    <div className="cell-client">{task.client_name}</div>
                    <div className="cell-project">{task.project_name}</div>
                    <div className="cell-step">{task.step_name}</div>
                    <div className="cell-task">
                      <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                      <span className="task-type-text">{task.task_type}</span>
                    </div>
                    <div>
                      <button
                        className={`status-btn ${task.status}`}
                        onClick={() => handleStatusToggle(task.id, task.status)}
                        disabled={updating === task.id}
                      >
                        {task.status === 'completed' ? (
                          <>
                            <span>Completed</span>
                            <img src="/icons/svg-8.svg" alt="check" />
                          </>
                        ) : (
                          <span>{updating === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                        )}
                      </button>
                    </div>
                    <div className="row-action" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="table-footer">
            <div className="footer-left">
              <span className="results-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="page-size-container">
                <span className="page-size-label">Results per page</span>
                <select
                  className="page-size-select"
                  value={pageSize}
                  onChange={e => handlePageSizeChange(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>
                <img src="/icons/svg-19.svg" alt="prev" />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn${page === p ? ' active' : ''}`} onClick={() => handlePageChange(p)}>
                  {p}
                </button>
              ))}
              <button className="page-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>
                <img src="/icons/svg-20.svg" alt="next" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="data-table-container grouped-view">
            {renderGroupedView()}
          </div>
          <div className="table-footer grouped-footer">
            <div className="footer-left">
              <span className="results-text">{totalItems} tasks across {totalClients} clients</span>
              <div className="page-size-container">
                <span className="page-size-label">Clients per page</span>
                <select
                  className="page-size-select"
                  value={clientsPerPage}
                  onChange={e => handleClientsPerPageChange(Number(e.target.value))}
                >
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
    </>
  );
}