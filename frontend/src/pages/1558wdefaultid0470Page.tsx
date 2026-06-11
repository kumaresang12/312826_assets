import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, get_tasks_grouped, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskStatus, GroupedTasksResponse, ClientTaskGroup, ProjectTaskGroup, GroupedTasksParams, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['All']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['All']));
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set(['All']));
  const [appliedFilters, setAppliedFilters] = useState<{clients: string[], projects: string[], taskTypes: string[]}>({clients: [], projects: [], taskTypes: []});
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await get_task_filter_options();
        setFilterOptions(options);
      } catch (e) {
        console.error('Failed to load filter options:', e);
      }
    };
    loadFilterOptions();
  }, []);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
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
      setTotalItems(response.total_tasks);
      setTotalPages(response.pagination.total_pages);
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
    const params: TaskListParams = {
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize,
    };
    if (appliedFilters.clients.length > 0) {
      params.client_name = appliedFilters.clients;
    }
    if (appliedFilters.projects.length > 0) {
      params.project_name = appliedFilters.projects;
    }
    if (appliedFilters.taskTypes.length > 0) {
      params.task_type = appliedFilters.taskTypes;
    }
    if (viewMode === 'list') {
      loadTasks(params);
    } else {
      loadGroupedTasks({ search, clients_per_page: clientsPerPage, page });
    }
  }, [viewMode, sortBy, order, page, pageSize, clientsPerPage, loadTasks, loadGroupedTasks, search, appliedFilters]);
  useEffect(() => {
    const interval = setInterval(() => {
      if (viewMode === 'list') {
        loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize });
      } else {
        loadGroupedTasks({ search, clients_per_page: clientsPerPage, page });
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [viewMode, search, sortBy, order, page, pageSize, clientsPerPage, loadTasks, loadGroupedTasks]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: string) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'list') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else {
        if (groupedData) {
          const updated = { ...groupedData };
          updated.clients = updated.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
            }))
          }));
          setGroupedData(updated);
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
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
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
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
  const handleClientFilterChange = (clientName: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (clientName === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(clientName)) {
        next.delete(clientName);
        if (next.size === 0) {
          return new Set(['All']);
        }
      } else {
        next.add(clientName);
      }
      return next;
    });
  };
  const handleProjectFilterChange = (projectName: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectName === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(projectName)) {
        next.delete(projectName);
        if (next.size === 0) {
          return new Set(['All']);
        }
      } else {
        next.add(projectName);
      }
      return next;
    });
  };
  const handleTaskTypeFilterChange = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'All') {
        return new Set(['All']);
      }
      next.delete('All');
      if (next.has(taskType)) {
        next.delete(taskType);
        if (next.size === 0) {
          return new Set(['All']);
        }
      } else {
        next.add(taskType);
      }
      return next;
    });
  };
  const handleClearFilters = () => {
    setSelectedClients(new Set(['All']));
    setSelectedProjects(new Set(['All']));
    setSelectedTaskTypes(new Set(['All']));
  };
  const handleApplyFilters = () => {
    const clients = selectedClients.has('All') ? [] : Array.from(selectedClients);
    const projects = selectedProjects.has('All') ? [] : Array.from(selectedProjects);
    const taskTypes = selectedTaskTypes.has('All') ? [] : Array.from(selectedTaskTypes);
    setAppliedFilters({ clients, projects, taskTypes });
    setPage(1);
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!selectedClients.has('All')) count += selectedClients.size;
    if (!selectedProjects.has('All')) count += selectedProjects.size;
    if (!selectedTaskTypes.has('All')) count += selectedTaskTypes.size;
    return count;
  };
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  if (error) {
    return (
      <div className="worklist-page">
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => viewMode === 'list' ? loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize }) : loadGroupedTasks({ search, clients_per_page: clientsPerPage, page })}>
            Retry
          </button>
        </div>
      </div>
    );
  }
  const renderFilterPanel = () => {
    if (!showFilterPanel) return null;
    const clientOptions = filterOptions?.clients || [];
    const projectOptions = filterOptions?.projects || [];
    const taskTypeOptions = filterOptions?.task_types || ['Review', 'Approval', 'Input Required'];
    return (
      <div className="filter-panel-overlay">
        <div className="filter-panel">
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-body">
            <div className="filter-column">
              <div className="filter-column-title">CLIENT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleClientFilterChange('All')}>
                  <div className={`filter-checkbox ${selectedClients.has('All') ? 'checked' : ''}`}>
                    {selectedClients.has('All') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {clientOptions.map((client) => (
                  <label key={client.id || client.name} className="filter-option" onClick={() => handleClientFilterChange(client.name || '')}>
                    <div className={`filter-checkbox ${selectedClients.has(client.name || '') ? 'checked' : ''}`}>
                      {selectedClients.has(client.name || '') && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-column">
              <div className="filter-column-title">PROJECT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleProjectFilterChange('All')}>
                  <div className={`filter-checkbox ${selectedProjects.has('All') ? 'checked' : ''}`}>
                    {selectedProjects.has('All') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {projectOptions.map((project) => (
                  <label key={project.id || project.name} className="filter-option" onClick={() => handleProjectFilterChange(project.name || '')}>
                    <div className={`filter-checkbox ${selectedProjects.has(project.name || '') ? 'checked' : ''}`}>
                      {selectedProjects.has(project.name || '') && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-column">
              <div className="filter-column-title">TASK</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleTaskTypeFilterChange('All')}>
                  <div className={`filter-checkbox ${selectedTaskTypes.has('All') ? 'checked' : ''}`}>
                    {selectedTaskTypes.has('All') && (
                      <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {taskTypeOptions.map((taskType) => (
                  <label key={taskType} className="filter-option" onClick={() => handleTaskTypeFilterChange(taskType)}>
                    <div className={`filter-checkbox ${selectedTaskTypes.has(taskType) ? 'checked' : ''}`}>
                      {selectedTaskTypes.has(taskType) && (
                        <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply({getActiveFilterCount()})</button>
          </div>
        </div>
      </div>
    );
  };
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="grouped-container">
        {groupedData.clients.map((client: ClientTaskGroup) => (
          <div key={client.client_id} className="client-group">
            <button className="client-header" onClick={() => toggleClient(client.client_id)}>
              <img src={`${BASE}/icons/svg-51.svg`} alt="expand" className="expand-icon" style={{ width: 16, height: 16, transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </button>
            {expandedClients.has(client.client_id) && client.projects.map((project: ProjectTaskGroup) => (
              <div key={project.project_id} className="project-group">
                <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                  <img src={`${BASE}/icons/svg-52.svg`} alt="expand" className="expand-icon" style={{ width: 14, height: 14, transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                  <span className="project-name">{project.project_name}</span>
                  <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                </button>
                {expandedProjects.has(project.project_id) && (
                  <div className="task-list">
                    <div className="task-list-header">
                      <span className="task-col-step">STEP</span>
                      <span className="task-col-task">TASK</span>
                      <span className="task-col-status">STATUS</span>
                    </div>
                    {project.tasks.map((task: Task) => (
                      <div key={task.id} className="task-row">
                        <span className="task-col-step task-step-text">{task.step_name}</span>
                        <span className="task-col-task">
                          <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                          <span className="task-type-label">{task.task_type}</span>
                        </span>
                        <span className="task-col-status">
                          <button
                            className={`status-btn ${task.status}`}
                            onClick={() => handleStatusToggle(task)}
                            disabled={updatingTask === task.id}
                          >
                            {task.status === 'completed' ? (
                              <>
                                Completed
                                <img src={`${BASE}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} />
                              </>
                            ) : 'Mark as Completed'}
                          </button>
                        </span>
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
  const renderListView = () => {
    return (
      <div className="task-table-container">
        <table className="task-table">
          <thead className="task-table-header">
            <tr>
              <th className="col-client">
                <div className="column-header" onClick={() => handleSort('client_name')}>
                  <span>Client</span>
                  <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
              </th>
              <th className="col-project">
                <div className="column-header" onClick={() => handleSort('project_name')}>
                  <span>Project</span>
                  <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
              </th>
              <th className="col-step">
                <div className="column-header" onClick={() => handleSort('step_name')}>
                  <span>Step</span>
                  <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
              </th>
              <th className="col-task">
                <div className="column-header" onClick={() => handleSort('task_type')}>
                  <span>Task</span>
                  <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
              </th>
              <th className="col-status">Status</th>
              <th className="col-action"></th>
            </tr>
          </thead>
          <tbody className="task-table-body">
            {loading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i}>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '75%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 28, width: 120 }} /></td>
                  <td></td>
                </tr>
              ))
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--color-primary)' }}>
                  No tasks found.
                </td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td className="cell-text">{task.project_name}</td>
                  <td className="cell-text">{task.step_name}</td>
                  <td>
                    <div className="cell-task">
                      <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                      <span className="task-type-text">{task.task_type}</span>
                    </div>
                  </td>
                  <td>
                    <div className="cell-status">
                      <button
                        className={`status-btn ${task.status}`}
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTask === task.id}
                      >
                        {task.status === 'completed' ? (
                          <>
                            Completed
                            <img src={`${BASE}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} />
                          </>
                        ) : 'Mark as Completed'}
                      </button>
                    </div>
                  </td>
                  <td></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    );
  };
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel ? 'active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
          <div className="filter-icon-placeholder" />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list view" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped view" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {renderFilterPanel()}
      {loading && viewMode === 'grouped' ? (
        <div className="grouped-container">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="client-group">
              <div className="client-header">
                <div className="loading-skeleton" style={{ height: 21, width: 120 }} />
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'grouped' ? renderGroupedView() : renderListView()}
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {viewMode === 'grouped' && groupedData
              ? `${groupedData.total_tasks} tasks across ${groupedData.total_clients} clients`
              : `Showing ${startItem}–${endItem} of ${totalItems} results`}
          </span>
          {viewMode === 'grouped' ? (
            <div className="page-size-container">
              <span className="pagination-text">Clients per page</span>
              <select
                className="page-size-select"
                value={clientsPerPage}
                onChange={(e) => handleClientsPerPageChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          ) : (
            <div className="page-size-container">
              <span className="pagination-text">Results per page</span>
              <select
                className="page-size-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          )}
        </div>
        <div className="pagination-controls">
          <button
            className="page-btn"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          <button
            className={`page-btn ${page === 1 ? 'active' : ''}`}
            onClick={() => setPage(1)}
          >
            1
          </button>
          {totalPages > 1 && (
            <button
              className={`page-btn ${page === 2 ? 'active' : ''}`}
              onClick={() => setPage(2)}
            >
              2
            </button>
          )}
          <button
            className="page-btn"
            disabled={page === totalPages || totalPages === 0}
            onClick={() => setPage(page + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    </div>
  );
}