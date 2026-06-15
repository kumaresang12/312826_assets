import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, get_worklist_tasks_grouped, update_worklist_task_status, get_worklist_filters } from '../api-client';
import type { WorklistTask, WorklistTasksParams, TaskStatus, SortByWorklist, Order, GroupedWorklistResponse, ClientWorklistGroup, GroupedWorklistParams, WorklistFiltersResponse, FilterOption } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortByWorklist>('assigned_at');
  const [order, setOrder] = useState<Order>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [allClientsChecked, setAllClientsChecked] = useState(true);
  const [allProjectsChecked, setAllProjectsChecked] = useState(true);
  const [allTaskTypesChecked, setAllTaskTypesChecked] = useState(true);

  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilters(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  const loadFlatTasks = useCallback(async (params: WorklistTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadGroupedTasks = useCallback(async (params: GroupedWorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_grouped(params);
      setGroupedData(response);
      const clientIds = new Set(response.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view === 'flat') {
      loadFlatTasks({ search, sort_by: sortBy, order, page, page_size: pageSize, view: 'flat' });
    } else {
      loadGroupedTasks({ search, clients_per_page: clientsPerPage });
    }
  }, [sortBy, order, page, pageSize, view, clientsPerPage, loadFlatTasks, loadGroupedTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (view === 'flat') {
        loadFlatTasks({ search, sort_by: sortBy, order, page: 1, page_size: pageSize, view: 'flat' });
        setPage(1);
      } else {
        loadGroupedTasks({ search, clients_per_page: clientsPerPage });
      }
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (column: SortByWorklist) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingId(task.id);
    if (view === 'flat') {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } else {
      setGroupedData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map(c => ({
            ...c,
            projects: c.projects.map(p => ({
              ...p,
              tasks: p.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
            }))
          }))
        };
      });
    }
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
    } catch (e) {
      if (view === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: task.status } : t));
      } else {
        setGroupedData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            clients: prev.clients.map(c => ({
              ...c,
              projects: c.projects.map(p => ({
                ...p,
                tasks: p.tasks.map(t => t.id === task.id ? { ...t, status: task.status } : t)
              }))
            }))
          };
        });
      }
      setError((e as Error).message);
    } finally {
      setUpdatingId(null);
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

  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const handleClientCheckbox = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
    setAllClientsChecked(false);
  };

  const handleProjectCheckbox = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
    setAllProjectsChecked(false);
  };

  const handleTaskTypeCheckbox = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
    setAllTaskTypesChecked(false);
  };

  const handleAllClientsToggle = () => {
    if (allClientsChecked) {
      setAllClientsChecked(false);
      setSelectedClients(new Set());
    } else {
      setAllClientsChecked(true);
      setSelectedClients(new Set());
    }
  };

  const handleAllProjectsToggle = () => {
    if (allProjectsChecked) {
      setAllProjectsChecked(false);
      setSelectedProjects(new Set());
    } else {
      setAllProjectsChecked(true);
      setSelectedProjects(new Set());
    }
  };

  const handleAllTaskTypesToggle = () => {
    if (allTaskTypesChecked) {
      setAllTaskTypesChecked(false);
      setSelectedTaskTypes(new Set());
    } else {
      setAllTaskTypesChecked(true);
      setSelectedTaskTypes(new Set());
    }
  };

  const handleClearAll = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
    setAllClientsChecked(true);
    setAllProjectsChecked(true);
    setAllTaskTypesChecked(true);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsChecked && selectedClients.size > 0) count += selectedClients.size;
    if (!allProjectsChecked && selectedProjects.size > 0) count += selectedProjects.size;
    if (!allTaskTypesChecked && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };

  const handleApplyFilters = () => {
    setShowFilters(false);
    if (view === 'flat') {
      loadFlatTasks({ search, sort_by: sortBy, order, page: 1, page_size: pageSize, view: 'flat' });
      setPage(1);
    } else {
      loadGroupedTasks({ search, clients_per_page: clientsPerPage });
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const activeFilterCount = getActiveFilterCount();

  return (
    <div style={{ position: 'relative' }}>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="toolbar-btn" style={{ borderColor: showFilters ? 'var(--color-secondary)' : 'var(--color-border-light)' }} onClick={() => setShowFilters(!showFilters)}>
          <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => setView('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`}
            onClick={() => setView('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {view === 'flat' ? (
        loading && tasks.length === 0 ? (
          <div className="loading-spinner">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <>
            <div className="data-table-container" style={{ position: 'relative' }}>
              {showFilters && filters && (
                <div className="filter-panel">
                  <div className="filter-panel-header">
                    <span className="filter-panel-title">Filters</span>
                  </div>
                  <div className="filter-panel-body">
                    <div className="filter-section">
                      <div className="filter-section-title">CLIENT</div>
                      <label className="filter-checkbox-item">
                        <input type="checkbox" checked={allClientsChecked} onChange={handleAllClientsToggle} />
                        <span className="filter-checkbox-custom" />
                        <span>All</span>
                      </label>
                      {filters.clients.map((client: FilterOption) => (
                        <label key={client.id} className="filter-checkbox-item">
                          <input type="checkbox" checked={!allClientsChecked && selectedClients.has(client.id)} onChange={() => handleClientCheckbox(client.id)} />
                          <span className="filter-checkbox-custom" />
                          <span>{client.name}</span>
                        </label>
                      ))}
                    </div>
                    <div className="filter-section">
                      <div className="filter-section-title">PROJECT</div>
                      <label className="filter-checkbox-item">
                        <input type="checkbox" checked={allProjectsChecked} onChange={handleAllProjectsToggle} />
                        <span className="filter-checkbox-custom" />
                        <span>All</span>
                      </label>
                      {filters.projects.map((project: FilterOption) => (
                        <label key={project.id} className="filter-checkbox-item">
                          <input type="checkbox" checked={!allProjectsChecked && selectedProjects.has(project.id)} onChange={() => handleProjectCheckbox(project.id)} />
                          <span className="filter-checkbox-custom" />
                          <span>{project.name}</span>
                        </label>
                      ))}
                    </div>
                    <div className="filter-section">
                      <div className="filter-section-title">TASK</div>
                      <label className="filter-checkbox-item">
                        <input type="checkbox" checked={allTaskTypesChecked} onChange={handleAllTaskTypesToggle} />
                        <span className="filter-checkbox-custom" />
                        <span>All</span>
                      </label>
                      {filters.task_types.map((taskType: string) => (
                        <label key={taskType} className="filter-checkbox-item">
                          <input type="checkbox" checked={!allTaskTypesChecked && selectedTaskTypes.has(taskType)} onChange={() => handleTaskTypeCheckbox(taskType)} />
                          <span className="filter-checkbox-custom" />
                          <span>{taskType}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-panel-footer">
                    <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
                    <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply({activeFilterCount})</button>
                  </div>
                </div>
              )}
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="col-client">
                      <div className="header-content" onClick={() => handleSort('client_name')}>
                        <span>Client</span>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                      </div>
                    </th>
                    <th className="col-project">
                      <div className="header-content" onClick={() => handleSort('project_name')}>
                        <span>Project</span>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                      </div>
                    </th>
                    <th className="col-step">
                      <div className="header-content" onClick={() => handleSort('step_name')}>
                        <span>Step</span>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                      </div>
                    </th>
                    <th className="col-task">
                      <div className="header-content" onClick={() => handleSort('task_type')}>
                        <span>Task</span>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                      </div>
                    </th>
                    <th className="col-status">
                      <span>Status</span>
                    </th>
                    <th className="col-action"></th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.id}>
                      <td className="col-client">
                        <span className="client-name">{task.client_name}</span>
                      </td>
                      <td className="col-project">{task.project_name}</td>
                      <td className="col-step">{task.step_name}</td>
                      <td className="col-task">
                        <div className="task-type-cell">
                          <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                          <span>{task.task_type}</span>
                        </div>
                      </td>
                      <td className="col-status">
                        <button
                          className={`status-btn ${task.status}`}
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingId === task.id}
                        >
                          {task.status === 'completed' ? (
                            <>
                              Completed
                              <img src={`${BASE}/icons/svg-114.svg`} alt="" />
                            </>
                          ) : (
                            'Mark as Completed'
                          )}
                        </button>
                      </td>
                      <td className="col-action">
                        <button className="action-btn" onClick={() => {}}>
                          <img src={`${BASE}/icons/svg-126.svg`} alt="Go" style={{ width: 16, height: 16 }} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination-bar">
              <div className="pagination-info">
                <span className="pagination-text">
                  Showing {startItem}–{endItem} of {totalItems} results
                </span>
                <div className="results-per-page">
                  <span className="pagination-text">Results per page</span>
                  <select
                    className="results-select"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              <div className="pagination-controls">
                <button
                  className="page-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`page-btn ${page === p ? 'active' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="page-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
                </button>
              </div>
            </div>
          </>
        )
      ) : (
        loading && !groupedData ? (
          <div className="loading-spinner">Loading tasks...</div>
        ) : !groupedData || groupedData.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <>
            <div className="grouped-table-container">
              {groupedData.clients.map((client: ClientWorklistGroup) => (
                <div key={client.client_id} className="client-group">
                  <button
                    className="client-header"
                    onClick={() => toggleClient(client.client_id)}
                  >
                    <img
                      src={`${BASE}/icons/svg-51.svg`}
                      alt=""
                      className={`chevron-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}
                    />
                    <span className="client-name-grouped">{client.client_name}</span>
                    <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                  </button>
                  {expandedClients.has(client.client_id) && (
                    <div className="client-content">
                      {client.projects.map((project) => (
                        <div key={project.project_id} className="project-group">
                          <button
                            className="project-header"
                            onClick={() => toggleProject(project.project_id)}
                          >
                            <img
                              src={`${BASE}/icons/svg-52.svg`}
                              alt=""
                              className={`chevron-icon-sm ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}
                            />
                            <span className="project-name">{project.project_name}</span>
                            <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                          </button>
                          {expandedProjects.has(project.project_id) && (
                            <div className="project-content">
                              <div className="tasks-table-header">
                                <div className="col-step-header">STEP</div>
                                <div className="col-task-header">TASK</div>
                                <div className="col-status-header">STATUS</div>
                                <div className="col-action-header"></div>
                              </div>
                              {project.tasks.map((task) => (
                                <div key={task.id} className="task-row">
                                  <div className="col-step-grouped">{task.step_name}</div>
                                  <div className="col-task-grouped">
                                    <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                                    <span>{task.task_type}</span>
                                  </div>
                                  <div className="col-status-grouped">
                                    <button
                                      className={`status-btn ${task.status}`}
                                      onClick={() => handleStatusToggle(task)}
                                      disabled={updatingId === task.id}
                                    >
                                      {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                                    </button>
                                  </div>
                                  <div className="col-action-grouped">
                                    <div className="action-arrow-btn" style={{ opacity: 0 }} />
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
            <div className="pagination-bar-grouped">
              <div className="pagination-info-grouped">
                <span className="pagination-text">{groupedData.total_tasks} tasks across {groupedData.total_clients} clients</span>
                <div className="results-per-page">
                  <span className="pagination-text">Clients per page</span>
                  <select
                    className="results-select"
                    value={clientsPerPage}
                    onChange={(e) => setClientsPerPage(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}