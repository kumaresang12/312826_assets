import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, get_task_filter_options, update_task_status } from '../api-client';
import type { Task, TaskListParams, TaskFilterOptions, TaskStatus, TaskType } from '../types';
interface GroupedData {
  client_name: string;
  projects: {
    project_name: string;
    tasks: Task[];
  }[];
}
interface FilterState {
  clients: Set<string>;
  projects: Set<string>;
  taskTypes: Set<string>;
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions>({ clients: [], projects: [], task_types: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: new Set(['All']), projects: new Set(['All']), taskTypes: new Set(['All']) });
  const [sortColumn, setSortColumn] = useState<'client_name' | 'project_name' | 'step_name' | 'task_type'>('client_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
      const clients = new Set(response.items.map(t => t.client_name));
      const projects = new Set(response.items.map(t => `${t.client_name}|${t.project_name}`));
      setExpandedClients(clients);
      setExpandedProjects(projects);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_task_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);
  useEffect(() => {
    loadTasks(filters);
    loadFilterOptions();
  }, [loadTasks, loadFilterOptions, filters]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };
  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      console.error('Failed to update task status:', e);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handleSort = (column: 'client_name' | 'project_name' | 'step_name' | 'task_type') => {
    const newOrder = sortColumn === column && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortColumn(column);
    setSortOrder(newOrder);
    setFilters(prev => ({ ...prev, sort_by: column, order: newOrder }));
  };
  const toggleClient = (clientName: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientName)) next.delete(clientName);
      else next.add(clientName);
      return next;
    });
  };
  const toggleProject = (key: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const toggleFilterOption = (category: 'clients' | 'projects' | 'taskTypes', value: string) => {
    setTempFilters(prev => {
      const newSet = new Set(prev[category]);
      if (value === 'All') {
        if (newSet.has('All')) {
          newSet.clear();
        } else {
          newSet.clear();
          newSet.add('All');
        }
      } else {
        newSet.delete('All');
        if (newSet.has(value)) {
          newSet.delete(value);
        } else {
          newSet.add(value);
        }
        if (newSet.size === 0) {
          newSet.add('All');
        }
      }
      return { ...prev, [category]: newSet };
    });
  };
  const clearAllFilters = () => {
    setTempFilters({ clients: new Set(['All']), projects: new Set(['All']), taskTypes: new Set(['All']) });
  };
  const applyFilters = () => {
    const clientNames = tempFilters.clients.has('All') ? undefined : Array.from(tempFilters.clients);
    const projectNames = tempFilters.projects.has('All') ? undefined : Array.from(tempFilters.projects);
    const taskTypes = tempFilters.taskTypes.has('All') ? undefined : Array.from(tempFilters.taskTypes) as TaskType[];
    setFilters(prev => ({
      ...prev,
      client_name: clientNames,
      project_name: projectNames,
      task_type: taskTypes,
      page: 1
    }));
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!tempFilters.clients.has('All')) count += tempFilters.clients.size;
    if (!tempFilters.projects.has('All')) count += tempFilters.projects.size;
    if (!tempFilters.taskTypes.has('All')) count += tempFilters.taskTypes.size;
    return count;
  };
  const getTaskTypeDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const groupTasksByClientAndProject = (tasks: Task[]): GroupedData[] => {
    const clientMap = new Map<string, Map<string, Task[]>>();
    tasks.forEach(task => {
      if (!clientMap.has(task.client_name)) {
        clientMap.set(task.client_name, new Map());
      }
      const projectMap = clientMap.get(task.client_name)!;
      if (!projectMap.has(task.project_name)) {
        projectMap.set(task.project_name, []);
      }
      projectMap.get(task.project_name)!.push(task);
    });
    const result: GroupedData[] = [];
    clientMap.forEach((projectMap, clientName) => {
      const projects: { project_name: string; tasks: Task[] }[] = [];
      projectMap.forEach((tasks, projectName) => {
        projects.push({ project_name: projectName, tasks });
      });
      result.push({ client_name: clientName, projects });
    });
    return result;
  };
  const groupedData = groupTasksByClientAndProject(tasks);
  const totalClients = groupedData.length;
  const totalTasks = tasks.length;
  const activeFilterCount = getActiveFilterCount();
  const renderFlatTable = () => (
    <div className="task-table-container">
      <div className="task-table-header">
        <button className="table-header-cell col-client" onClick={() => handleSort('client_name')}>
          <span>Client</span>
          <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
        </button>
        <button className="table-header-cell col-project" onClick={() => handleSort('project_name')}>
          <span>Project</span>
          <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
        </button>
        <button className="table-header-cell col-step" onClick={() => handleSort('step_name')}>
          <span>Step</span>
          <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
        </button>
        <button className="table-header-cell col-task" onClick={() => handleSort('task_type')}>
          <span>Task</span>
          <img src={`${BASE}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
        </button>
        <div className="table-header-cell col-status">
          <span>Status</span>
        </div>
        <div className="col-action" />
      </div>
      {showFilterPanel && (
        <div className="filter-panel">
          <div className="filter-panel-content">
            <div className="filter-panel-header">Filters</div>
            <div className="filter-columns">
              <div className="filter-column">
                <div className="filter-column-title">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleFilterOption('clients', 'All')}>
                    <div className={`filter-checkbox ${tempFilters.clients.has('All') ? 'checked' : ''}`}>
                      {tempFilters.clients.has('All') && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.clients.map(client => (
                    <label key={client} className="filter-option" onClick={() => toggleFilterOption('clients', client)}>
                      <div className={`filter-checkbox ${tempFilters.clients.has(client) ? 'checked' : ''}`}>
                        {tempFilters.clients.has(client) && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{client}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleFilterOption('projects', 'All')}>
                    <div className={`filter-checkbox ${tempFilters.projects.has('All') ? 'checked' : ''}`}>
                      {tempFilters.projects.has('All') && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.projects.map(project => (
                    <label key={project} className="filter-option" onClick={() => toggleFilterOption('projects', project)}>
                      <div className={`filter-checkbox ${tempFilters.projects.has(project) ? 'checked' : ''}`}>
                        {tempFilters.projects.has(project) && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{project}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column">
                <div className="filter-column-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-option" onClick={() => toggleFilterOption('taskTypes', 'All')}>
                    <div className={`filter-checkbox ${tempFilters.taskTypes.has('All') ? 'checked' : ''}`}>
                      {tempFilters.taskTypes.has('All') && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions.task_types.map(taskType => (
                    <label key={taskType} className="filter-option" onClick={() => toggleFilterOption('taskTypes', taskType)}>
                      <div className={`filter-checkbox ${tempFilters.taskTypes.has(taskType) ? 'checked' : ''}`}>
                        {tempFilters.taskTypes.has(taskType) && <svg viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="clear-all-btn" onClick={clearAllFilters}>Clear All</button>
            <button className="apply-btn" onClick={applyFilters}>Apply({activeFilterCount})</button>
          </div>
        </div>
      )}
      <div className="table-content-wrapper">
        {error ? (
          <div className="error-state">
            <span className="error-state-text">Unable to load tasks. Please try again.</span>
            <button className="retry-btn" onClick={() => loadTasks(filters)}>Retry</button>
          </div>
        ) : loading ? (
          <div style={{ padding: 16 }}>
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 1 }} />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="task-row">
              <div className="task-cell client-name col-client">{task.client_name}</div>
              <div className="task-cell project-name col-project">{task.project_name}</div>
              <div className="task-cell step-name col-step">{task.step_name}</div>
              <div className="task-cell col-task" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                <span className="task-type-label">{task.task_type}</span>
              </div>
              <div className="task-cell col-status">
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
              <div className="col-action" />
            </div>
          ))
        )}
      </div>
    </div>
  );
  const renderGroupedTable = () => (
    <div className="grouped-table-container">
      {error ? (
        <div className="error-state">
          <span className="error-state-text">Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={() => loadTasks(filters)}>Retry</button>
        </div>
      ) : loading ? (
        <div style={{ padding: 16 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="loading-skeleton" style={{ height: 52, marginBottom: 1 }} />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
        </div>
      ) : (
        groupedData.map(client => {
          const clientProjectCount = client.projects.length;
          const clientTaskCount = client.projects.reduce((sum, p) => sum + p.tasks.length, 0);
          const isClientExpanded = expandedClients.has(client.client_name);
          return (
            <div key={client.client_name} className="client-group">
              <button className="client-header" onClick={() => toggleClient(client.client_name)}>
                <img src={`${BASE}/icons/svg-51.svg`} alt="expand" style={{ width: 16, height: 16, transform: isClientExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{clientProjectCount} project{clientProjectCount !== 1 ? 's' : ''} · {clientTaskCount} task{clientTaskCount !== 1 ? 's' : ''}</span>
              </button>
              {isClientExpanded && client.projects.map(project => {
                const projectKey = `${client.client_name}|${project.project_name}`;
                const isProjectExpanded = expandedProjects.has(projectKey);
                const stepCount = new Set(project.tasks.map(t => t.step_name)).size;
                return (
                  <div key={projectKey} className="project-group">
                    <button className="project-header" onClick={() => toggleProject(projectKey)}>
                      <img src={`${BASE}/icons/svg-52.svg`} alt="expand" style={{ width: 14, height: 14, transform: isProjectExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{stepCount} step{stepCount !== 1 ? 's' : ''} · {project.tasks.length} task{project.tasks.length !== 1 ? 's' : ''}</span>
                    </button>
                    {isProjectExpanded && (
                      <>
                        <div className="task-subheader">
                          <span className="subheader-step">STEP</span>
                          <span className="subheader-task">TASK</span>
                          <span className="subheader-status">STATUS</span>
                        </div>
                        {project.tasks.map(task => (
                          <div key={task.id} className="grouped-task-row">
                            <span className="task-step-name">{task.step_name}</span>
                            <div className="task-type-cell">
                              <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                              <span className="task-type-label">{task.task_type}</span>
                            </div>
                            <div className="task-status-cell">
                              <button
                                className={`status-btn ${task.status}`}
                                onClick={() => handleStatusToggle(task)}
                                disabled={updatingTask === task.id}
                              >
                                {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel ? 'active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
          <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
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
      {viewMode === 'list' ? renderFlatTable() : renderGroupedTable()}
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {((pagination.page - 1) * pagination.page_size) + 1}–{Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} results</span>
          <div className="page-size-selector">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-select"
              value={pagination.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="page-btn nav"
            disabled={pagination.page === 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 3) }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`page-btn number ${pagination.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              {page}
            </button>
          ))}
          <button
            className="page-btn nav"
            disabled={pagination.page === pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    </div>
  );
}