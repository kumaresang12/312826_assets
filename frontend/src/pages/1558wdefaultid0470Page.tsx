import React, { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, update_task_status, get_filter_options } from '../api-client';
import type { TaskResponse, TaskListParams, GroupedTaskListResponse, GroupedClient, GroupedProject, GroupedTaskItem, FilterOptionsResponse, TaskType } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTaskListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<TaskListParams['sort_by']>('assigned_at');
  const [order, setOrder] = useState<TaskListParams['order']>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<TaskType>>(new Set());
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set());
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set());
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<Set<TaskType>>(new Set());
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await get_filter_options();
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
  const loadGroupedTasks = useCallback(async (params: { search?: string; clients_per_page?: number; client_id?: string; project_id?: string; task_type?: string }) => {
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
  const buildParams = useCallback(() => {
    const params: TaskListParams = {
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize,
      view: viewMode,
    };
    if (selectedClients.size > 0) {
      params.client_id = Array.from(selectedClients);
    }
    if (selectedProjects.size > 0) {
      params.project_id = Array.from(selectedProjects);
    }
    if (selectedTaskTypes.size > 0) {
      params.task_type = Array.from(selectedTaskTypes);
    }
    return params;
  }, [search, sortBy, order, page, pageSize, viewMode, selectedClients, selectedProjects, selectedTaskTypes]);
  useEffect(() => {
    if (viewMode === 'flat') {
      loadTasks(buildParams());
    } else {
      const groupedParams: { search?: string; clients_per_page?: number; client_id?: string; project_id?: string; task_type?: string } = {
        search,
        clients_per_page: clientsPerPage,
      };
      if (selectedClients.size === 1) {
        groupedParams.client_id = Array.from(selectedClients)[0];
      }
      if (selectedProjects.size === 1) {
        groupedParams.project_id = Array.from(selectedProjects)[0];
      }
      if (selectedTaskTypes.size === 1) {
        groupedParams.task_type = Array.from(selectedTaskTypes)[0];
      }
      loadGroupedTasks(groupedParams);
    }
  }, [loadTasks, loadGroupedTasks, buildParams, sortBy, order, page, pageSize, viewMode, clientsPerPage, selectedClients, selectedProjects, selectedTaskTypes]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      if (viewMode === 'flat') {
        loadTasks(buildParams());
      } else {
        loadGroupedTasks({ search, clients_per_page: clientsPerPage });
      }
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);
  const handleSort = (column: TaskListParams['sort_by']) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setPage(1);
  };
  const handleToggleStatus = async (task: TaskResponse | GroupedTaskItem) => {
    setUpdatingTask(task.id);
    try {
      const updated = await update_task_status(task.id, { is_completed: !task.is_completed });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      } else {
        loadGroupedTasks({ search, clients_per_page: clientsPerPage });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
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
  const handleOpenFilterPanel = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedTaskTypes(new Set(selectedTaskTypes));
    setShowFilterPanel(true);
  };
  const handleCloseFilterPanel = () => {
    setShowFilterPanel(false);
  };
  const handleClearAllFilters = () => {
    setTempSelectedClients(new Set());
    setTempSelectedProjects(new Set());
    setTempSelectedTaskTypes(new Set());
  };
  const handleApplyFilters = () => {
    setSelectedClients(new Set(tempSelectedClients));
    setSelectedProjects(new Set(tempSelectedProjects));
    setSelectedTaskTypes(new Set(tempSelectedTaskTypes));
    setPage(1);
    setShowFilterPanel(false);
  };
  const toggleTempClient = (clientId: string) => {
    setTempSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  const toggleTempProject = (projectId: string) => {
    setTempSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };
  const toggleTempTaskType = (taskType: TaskType) => {
    setTempSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) {
        next.delete(taskType);
      } else {
        next.add(taskType);
      }
      return next;
    });
  };
  const toggleAllClients = () => {
    if (tempSelectedClients.size === 0 && filterOptions) {
      setTempSelectedClients(new Set(filterOptions.clients.map(c => c.id)));
    } else {
      setTempSelectedClients(new Set());
    }
  };
  const toggleAllProjects = () => {
    if (tempSelectedProjects.size === 0 && filterOptions) {
      setTempSelectedProjects(new Set(filterOptions.projects.map(p => p.id)));
    } else {
      setTempSelectedProjects(new Set());
    }
  };
  const toggleAllTaskTypes = () => {
    if (tempSelectedTaskTypes.size === 0 && filterOptions) {
      setTempSelectedTaskTypes(new Set(filterOptions.task_types));
    } else {
      setTempSelectedTaskTypes(new Set());
    }
  };
  const getActiveFilterCount = () => {
    return tempSelectedClients.size + tempSelectedProjects.size + tempSelectedTaskTypes.size;
  };
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="worklist-grouped-container">
        {groupedData.clients.map((client: GroupedClient) => (
          <div key={client.client_id} className="worklist-client-group">
            <button className="worklist-client-header" onClick={() => toggleClient(client.client_id)}>
              <img src={`${import.meta.env.BASE_URL}/icons/svg-51.svg`} alt="expand" style={{width:16,height:16,transform:expandedClients.has(client.client_id)?'rotate(0deg)':'rotate(-90deg)',transition:'transform 0.2s'}} />
              <span className="worklist-client-name">{client.client_name}</span>
              <span className="worklist-client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
            </button>
            {expandedClients.has(client.client_id) && (
              <div className="worklist-projects-container">
                {client.projects.map((project: GroupedProject) => (
                  <div key={project.project_id} className="worklist-project-group">
                    <button className="worklist-project-header" onClick={() => toggleProject(project.project_id)}>
                      <img src={`${import.meta.env.BASE_URL}/icons/svg-52.svg`} alt="expand" style={{width:14,height:14,transform:expandedProjects.has(project.project_id)?'rotate(0deg)':'rotate(-90deg)',transition:'transform 0.2s'}} />
                      <span className="worklist-project-name">{project.project_name}</span>
                      <span className="worklist-project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                    </button>
                    {expandedProjects.has(project.project_id) && (
                      <div className="worklist-tasks-container">
                        <div className="worklist-tasks-header">
                          <span className="worklist-tasks-header-cell step">STEP</span>
                          <span className="worklist-tasks-header-cell task">TASK</span>
                          <span className="worklist-tasks-header-cell status">STATUS</span>
                        </div>
                        {project.tasks.map((task: GroupedTaskItem) => (
                          <div key={task.id} className="worklist-task-row">
                            <div className="worklist-task-cell step">
                              <span className="worklist-task-step-name">{task.step_name}</span>
                            </div>
                            <div className="worklist-task-cell task">
                              <span className={`worklist-task-indicator ${getTaskTypeClass(task.task_type)}`}></span>
                              <span className="worklist-task-type-text">{task.task_type}</span>
                            </div>
                            <div className="worklist-task-cell status">
                              <button
                                className={`worklist-status-btn ${task.is_completed ? 'completed' : ''}`}
                                onClick={() => handleToggleStatus(task)}
                                disabled={updatingTask === task.id}
                              >
                                {task.is_completed ? (
                                  <>
                                    Completed
                                    <img src={`${import.meta.env.BASE_URL}/icons/svg-114.svg`} alt="check" style={{width:13,height:13}} />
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
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search">
          <img src={`${import.meta.env.BASE_URL}/icons/svg-106.svg`} alt="search" className="worklist-search-icon" />
          <input
            type="text"
            className="worklist-search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className={`worklist-filter-btn ${showFilterPanel ? 'active' : ''}`} onClick={handleOpenFilterPanel}>
          <img src={`${import.meta.env.BASE_URL}/icons/material.svg`} alt="filter" style={{width:18,height:18}} />
        </button>
        <div className="worklist-view-toggle">
          <button className={`worklist-view-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-107.svg`} alt="list" style={{width:16,height:16}} />
          </button>
          <div className="worklist-view-divider"></div>
          <button className={`worklist-view-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-108.svg`} alt="grouped" style={{width:16,height:16}} />
          </button>
        </div>
      </div>
      {error && (
        <div style={{padding:16,background:'rgba(221,60,60,0.1)',borderRadius:8,marginBottom:12,color:'var(--color-error)'}}>
          {error}
          <button onClick={() => viewMode === 'flat' ? loadTasks(buildParams()) : loadGroupedTasks({ search, clients_per_page: clientsPerPage })} style={{marginLeft:12,padding:'4px 12px',background:'var(--color-error)',color:'#fff',border:'none',borderRadius:4,cursor:'pointer'}}>Retry</button>
        </div>
      )}
      <div className="worklist-content-wrapper">
        <div className="worklist-main-content">
          {viewMode === 'flat' ? (
            <>
              <div className="worklist-table-container">
                <div className="worklist-table-header">
                  <button className="worklist-table-header-cell client" onClick={() => handleSort('client_name')}>
                    <span className="worklist-table-header-text">Client</span>
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-table-header-sort" />
                  </button>
                  <button className="worklist-table-header-cell project" onClick={() => handleSort('project_name')}>
                    <span className="worklist-table-header-text">Project</span>
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-table-header-sort" />
                  </button>
                  <button className="worklist-table-header-cell step" onClick={() => handleSort('step_name')}>
                    <span className="worklist-table-header-text">Step</span>
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-table-header-sort" />
                  </button>
                  <button className="worklist-table-header-cell task" onClick={() => handleSort('task_type')}>
                    <span className="worklist-table-header-text">Task</span>
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-table-header-sort" />
                  </button>
                  <div className="worklist-table-header-cell status">
                    <span className="worklist-table-header-text">Status</span>
                  </div>
                </div>
                <div className="worklist-table-body">
                  {loading ? (
                    <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>Loading...</div>
                  ) : tasks.length === 0 ? (
                    <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>No tasks pending</div>
                  ) : (
                    tasks.map(task => (
                      <div key={task.id} className="worklist-table-row">
                        <div className="worklist-table-cell client">
                          <span className="worklist-cell-client">{task.client_name}</span>
                        </div>
                        <div className="worklist-table-cell project">
                          <span className="worklist-cell-text">{task.project_name}</span>
                        </div>
                        <div className="worklist-table-cell step">
                          <span className="worklist-cell-text">{task.step_name}</span>
                        </div>
                        <div className="worklist-table-cell task">
                          <span className={`worklist-task-indicator ${getTaskTypeClass(task.task_type)}`}></span>
                          <span className="worklist-task-type">{task.task_type}</span>
                        </div>
                        <div className="worklist-table-cell status">
                          <button
                            className={`worklist-status-btn ${task.is_completed ? 'completed' : ''}`}
                            onClick={() => handleToggleStatus(task)}
                            disabled={updatingTask === task.id}
                          >
                            {task.is_completed ? (
                              <>
                                Completed
                                <img src={`${import.meta.env.BASE_URL}/icons/svg-114.svg`} alt="check" style={{width:13,height:13}} />
                              </>
                            ) : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="worklist-pagination">
                <div className="worklist-pagination-info">
                  <span className="worklist-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
                  <div className="worklist-pagination-select-wrapper">
                    <span className="worklist-pagination-text">Results per page</span>
                    <select
                      className="worklist-pagination-select"
                      value={pageSize}
                      onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                  </div>
                </div>
                <div className="worklist-pagination-controls">
                  <button
                    className="worklist-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-125.svg`} alt="prev" style={{width:16,height:16}} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
                    <button
                      key={p}
                      className={`worklist-pagination-btn ${page === p ? 'active' : ''}`}
                      onClick={() => setPage(p)}
                    >
                      <span>{p}</span>
                    </button>
                  ))}
                  <button
                    className="worklist-pagination-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  >
                    <img src={`${import.meta.env.BASE_URL}/icons/svg-126.svg`} alt="next" style={{width:16,height:16}} />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="worklist-table-container">
                {loading ? (
                  <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>Loading...</div>
                ) : !groupedData || groupedData.clients.length === 0 ? (
                  <div style={{padding:40,textAlign:'center',color:'var(--color-primary)'}}>No tasks pending</div>
                ) : (
                  renderGroupedView()
                )}
              </div>
              <div className="worklist-pagination">
                <div className="worklist-pagination-info">
                  <span className="worklist-pagination-text">{groupedData?.total_tasks || 0} tasks across {groupedData?.total_clients || 0} clients</span>
                  <div className="worklist-pagination-select-wrapper">
                    <span className="worklist-pagination-text">Clients per page</span>
                    <select
                      className="worklist-pagination-select"
                      value={clientsPerPage}
                      onChange={(e) => setClientsPerPage(Number(e.target.value))}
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
        </div>
        {showFilterPanel && (
          <div className="worklist-filter-panel">
            <div className="worklist-filter-panel-header">
              <span className="worklist-filter-panel-title">Filters</span>
            </div>
            <div className="worklist-filter-panel-content">
              <div className="worklist-filter-section">
                <span className="worklist-filter-section-title">CLIENT</span>
                <label className="worklist-filter-checkbox">
                  <input
                    type="checkbox"
                    checked={filterOptions ? tempSelectedClients.size === 0 || tempSelectedClients.size === filterOptions.clients.length : false}
                    onChange={toggleAllClients}
                  />
                  <span className="worklist-filter-checkbox-custom"></span>
                  <span className="worklist-filter-checkbox-label">All</span>
                </label>
                {filterOptions?.clients.map(client => (
                  <label key={client.id} className="worklist-filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.has(client.id)}
                      onChange={() => toggleTempClient(client.id)}
                    />
                    <span className="worklist-filter-checkbox-custom"></span>
                    <span className="worklist-filter-checkbox-label">{client.name}</span>
                  </label>
                ))}
              </div>
              <div className="worklist-filter-section">
                <span className="worklist-filter-section-title">PROJECT</span>
                <label className="worklist-filter-checkbox">
                  <input
                    type="checkbox"
                    checked={filterOptions ? tempSelectedProjects.size === 0 || tempSelectedProjects.size === filterOptions.projects.length : false}
                    onChange={toggleAllProjects}
                  />
                  <span className="worklist-filter-checkbox-custom"></span>
                  <span className="worklist-filter-checkbox-label">All</span>
                </label>
                {filterOptions?.projects.map(project => (
                  <label key={project.id} className="worklist-filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.has(project.id)}
                      onChange={() => toggleTempProject(project.id)}
                    />
                    <span className="worklist-filter-checkbox-custom"></span>
                    <span className="worklist-filter-checkbox-label">{project.name}</span>
                  </label>
                ))}
              </div>
              <div className="worklist-filter-section">
                <span className="worklist-filter-section-title">TASK</span>
                <label className="worklist-filter-checkbox">
                  <input
                    type="checkbox"
                    checked={filterOptions ? tempSelectedTaskTypes.size === 0 || tempSelectedTaskTypes.size === filterOptions.task_types.length : false}
                    onChange={toggleAllTaskTypes}
                  />
                  <span className="worklist-filter-checkbox-custom"></span>
                  <span className="worklist-filter-checkbox-label">All</span>
                </label>
                {filterOptions?.task_types.map(taskType => (
                  <label key={taskType} className="worklist-filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.has(taskType)}
                      onChange={() => toggleTempTaskType(taskType)}
                    />
                    <span className="worklist-filter-checkbox-custom"></span>
                    <span className="worklist-filter-checkbox-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="worklist-filter-panel-footer">
              <button className="worklist-filter-clear-btn" onClick={handleClearAllFilters}>
                Clear All
              </button>
              <button className="worklist-filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}