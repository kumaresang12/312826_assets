import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, get_clients, get_projects, complete_task } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, Client, Project } from '../types';
interface GroupedClient {
  client_id: string;
  client_name: string;
  projects: GroupedProject[];
  project_count: number;
  task_count: number;
}
interface GroupedProject {
  project_id: string;
  project_name: string;
  tasks: Task[];
  step_count: number;
  task_count: number;
}
interface FilterState {
  clients: Set<string>;
  projects: Set<string>;
  taskTypes: Set<string>;
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<{ page: number; page_size: 10 | 25 | 50; total_items: number; total_pages: number }>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [summary, setSummary] = useState({ total_tasks: 0, total_clients: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [sortBy, setSortBy] = useState<TaskListParams['sort_by']>('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [clientsList, setClientsList] = useState<Client[]>([]);
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    clients: new Set(['all']),
    projects: new Set(['all']),
    taskTypes: new Set(['all'])
  });
  const [tempFilters, setTempFilters] = useState<FilterState>({
    clients: new Set(['all']),
    projects: new Set(['all']),
    taskTypes: new Set(['all'])
  });
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    try {
      const res: TaskListResponse = await get_tasks({
        search: params.search || undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || order,
        page: params.page || pagination.page,
        page_size: params.page_size !== undefined ? params.page_size : pagination.page_size,
        view: params.view || view,
      });
      setTasks(res.items);
      const resPagination = res.pagination;
      const validPageSize = (resPagination.page_size === 10 || resPagination.page_size === 25 || resPagination.page_size === 50) ? resPagination.page_size : 10;
      setPagination({ ...resPagination, page_size: validPageSize });
      if (res.summary) {
        setSummary(res.summary);
      }
      if (res.items.length > 0) {
        const clientIds = new Set(res.items.map(t => t.client_id));
        const projectIds = new Set(res.items.map(t => t.project_id));
        setExpandedClients(clientIds);
        setExpandedProjects(projectIds);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, pagination.page, pagination.page_size, view]);
  const loadFiltersData = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        get_clients({ page_size: 50 }),
        get_projects({ page_size: 50 })
      ]);
      setClientsList(clientsRes.items);
      setProjectsList(projectsRes.items);
    } catch (e) {
      console.error(e);
    }
  }, []);
  useEffect(() => {
    loadTasks();
    loadFiltersData();
  }, []);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: TaskListParams['sort_by']) => {
    const newOrder = sortBy === field && order === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setOrder(newOrder);
    loadTasks({ sort_by: field, order: newOrder, page: 1 });
  };
  const handleViewChange = (newView: 'flat' | 'grouped') => {
    setView(newView);
    loadTasks({ view: newView, page: 1 });
  };
  const handlePageChange = (page: number) => {
    loadTasks({ page });
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value) as 10 | 25 | 50;
    loadTasks({ page_size: size, page: 1 });
  };
  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
    } catch (e) {
      console.error(e);
    } finally {
      setCompleting(null);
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
  const toggleFilterPanel = () => {
    if (!showFilters) {
      setTempFilters({
        clients: new Set(filters.clients),
        projects: new Set(filters.projects),
        taskTypes: new Set(filters.taskTypes)
      });
    }
    setShowFilters(!showFilters);
  };
  const handleFilterToggle = (category: 'clients' | 'projects' | 'taskTypes', value: string) => {
    setTempFilters(prev => {
      const newSet = new Set(prev[category]);
      if (value === 'all') {
        return { ...prev, [category]: new Set(['all']) };
      }
      newSet.delete('all');
      if (newSet.has(value)) {
        newSet.delete(value);
        if (newSet.size === 0) {
          newSet.add('all');
        }
      } else {
        newSet.add(value);
      }
      return { ...prev, [category]: newSet };
    });
  };
  const handleClearFilters = () => {
    setTempFilters({
      clients: new Set(['all']),
      projects: new Set(['all']),
      taskTypes: new Set(['all'])
    });
  };
  const handleApplyFilters = () => {
    setFilters(tempFilters);
    setShowFilters(false);
    loadTasks({ page: 1 });
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!filters.clients.has('all')) count += filters.clients.size;
    if (!filters.projects.has('all')) count += filters.projects.size;
    if (!filters.taskTypes.has('all')) count += filters.taskTypes.size;
    return count;
  };
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'REVIEW': return 'review';
      case 'APPROVAL': return 'approval';
      case 'INPUT_REQUIRED': return 'input-required';
      default: return '';
    }
  };
  const formatTaskType = (type: string) => {
    switch (type) {
      case 'REVIEW': return 'Review';
      case 'APPROVAL': return 'Approval';
      case 'INPUT_REQUIRED': return 'Input Required';
      default: return type;
    }
  };
  const groupTasksByClient = (tasks: Task[]): GroupedClient[] => {
    const clientMap = new Map<string, GroupedClient>();
    tasks.forEach(task => {
      if (!clientMap.has(task.client_id)) {
        clientMap.set(task.client_id, {
          client_id: task.client_id,
          client_name: task.client_name,
          projects: [],
          project_count: 0,
          task_count: 0
        });
      }
      const client = clientMap.get(task.client_id)!;
      let project = client.projects.find(p => p.project_id === task.project_id);
      if (!project) {
        project = {
          project_id: task.project_id,
          project_name: task.project_name,
          tasks: [],
          step_count: 0,
          task_count: 0
        };
        client.projects.push(project);
        client.project_count++;
      }
      project.tasks.push(task);
      project.task_count++;
      client.task_count++;
      const stepSet = new Set(project.tasks.map(t => t.step_id));
      project.step_count = stepSet.size;
    });
    return Array.from(clientMap.values());
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const groupedClients = groupTasksByClient(tasks);
  const filterCount = getActiveFilterCount();
  if (view === 'grouped') {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="page-toolbar">
          <div className="search-container">
            <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={handleSearchChange}
            />
          </div>
          <button className={`filter-btn ${showFilters ? 'active' : ''}`} onClick={toggleFilterPanel}>
            <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${view !== 'grouped' ? 'active' : ''}`}
              onClick={() => handleViewChange('flat')}
            >
              <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`}
              onClick={() => handleViewChange('grouped')}
            >
              <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" />
            </button>
          </div>
        </div>
        <div className="grouped-container">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <span className="table-cell-text">Loading...</span>
            </div>
          ) : groupedClients.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center' }}>
              <span className="table-cell-text">No tasks found.</span>
            </div>
          ) : (
            groupedClients.map(client => (
              <div key={client.client_id} className="client-accordion">
                <button className="client-header" onClick={() => toggleClient(client.client_id)}>
                  <img src={`${BASE}/icons/svg-109.svg`} alt="expand" className="client-header-icon" />
                  <span className="client-header-name">{client.client_name}</span>
                  <span className="client-header-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </button>
                {expandedClients.has(client.client_id) && (
                  <div>
                    {client.projects.map(project => (
                      <div key={project.project_id} className="project-accordion">
                        <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                          <img src={`${BASE}/icons/svg-109.svg`} alt="expand" className="project-header-icon" />
                          <span className="project-header-name">{project.project_name}</span>
                          <span className="project-header-meta">{project.step_count} steps · {project.task_count} tasks</span>
                        </button>
                        {expandedProjects.has(project.project_id) && (
                          <div>
                            <div className="step-table-header">
                              <span className="step-table-header-cell step-col-step">STEP</span>
                              <span className="step-table-header-cell step-col-task">TASK</span>
                              <span className="step-table-header-cell step-col-status">STATUS</span>
                              <span className="step-table-header-cell step-col-actions"></span>
                            </div>
                            {project.tasks.map(task => (
                              <div key={task.id} className="task-row">
                                <div className="task-row-step">
                                  <span className="task-row-step-text">{task.step_name}</span>
                                </div>
                                <div className="task-row-task">
                                  <span className={`task-row-task-dot ${getTaskTypeClass(task.task_type)}`} />
                                  <span className="task-row-task-text">{formatTaskType(task.task_type)}</span>
                                </div>
                                <div className="task-row-status">
                                  {task.status === 'COMPLETED' ? (
                                    <div className="completed-badge">
                                      <span>Completed</span>
                                      <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                                    </div>
                                  ) : (
                                    <button
                                      className="mark-complete-btn"
                                      onClick={() => handleComplete(task.id)}
                                      disabled={completing === task.id}
                                    >
                                      <span>{completing === task.id ? 'Completing...' : 'Mark as Completed'}</span>
                                    </button>
                                  )}
                                </div>
                                <div className="task-row-actions"></div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        <div className="grouped-pagination">
          <span className="grouped-pagination-text">{summary.total_tasks || pagination.total_items} tasks across {summary.total_clients || groupedClients.length} clients</span>
          <div className="grouped-pagination-select-container">
            <span className="grouped-pagination-text">Clients per page</span>
            <div className="grouped-pagination-select-wrapper">
              <select
                className="grouped-pagination-select"
                value={pagination.page_size}
                onChange={handlePageSizeChange}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="grouped-pagination-select-icon" />
            </div>
          </div>
        </div>
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className={`filter-btn ${showFilters ? 'active' : ''}`} onClick={toggleFilterPanel}>
          <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewChange('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${view !== 'flat' ? 'active' : ''}`}
            onClick={() => handleViewChange('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      <div className="table-container">
        <div className="table-header">
          <button className="table-header-cell col-client" onClick={() => handleSort('client_name')}>
            <span className="table-header-cell-text">Client</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-cell-icon" />
          </button>
          <button className="table-header-cell col-project" onClick={() => handleSort('project_name')}>
            <span className="table-header-cell-text">Project</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-cell-icon" />
          </button>
          <button className="table-header-cell col-step" onClick={() => handleSort('step_name')}>
            <span className="table-header-cell-text">Step</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-cell-icon" />
          </button>
          <button className="table-header-cell col-task" onClick={() => handleSort('task_type')}>
            <span className="table-header-cell-text">Task</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-cell-icon" />
          </button>
          <div className="table-header-cell col-status">
            <span className="table-header-cell-text">Status</span>
          </div>
          <div className="table-header-cell col-actions" />
        </div>
        {showFilters && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-column">
                <div className="filter-column-title">CLIENT</div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('clients', 'all')}
                >
                  <div className={`filter-checkbox ${tempFilters.clients.has('all') ? 'checked' : ''}`}>
                    {tempFilters.clients.has('all') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {clientsList.slice(0, 4).map(client => (
                  <div
                    key={client.id}
                    className="filter-option"
                    onClick={() => handleFilterToggle('clients', client.id)}
                  >
                    <div className={`filter-checkbox ${tempFilters.clients.has(client.id) ? 'checked' : ''}`}>
                      {tempFilters.clients.has(client.id) && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                  </div>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">PROJECT</div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('projects', 'all')}
                >
                  <div className={`filter-checkbox ${tempFilters.projects.has('all') ? 'checked' : ''}`}>
                    {tempFilters.projects.has('all') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {projectsList.slice(0, 4).map(project => (
                  <div
                    key={project.id}
                    className="filter-option"
                    onClick={() => handleFilterToggle('projects', project.id)}
                  >
                    <div className={`filter-checkbox ${tempFilters.projects.has(project.id) ? 'checked' : ''}`}>
                      {tempFilters.projects.has(project.id) && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">{project.name}</span>
                  </div>
                ))}
              </div>
              <div className="filter-column">
                <div className="filter-column-title">TASK</div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('taskTypes', 'all')}
                >
                  <div className={`filter-checkbox ${tempFilters.taskTypes.has('all') ? 'checked' : ''}`}>
                    {tempFilters.taskTypes.has('all') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('taskTypes', 'REVIEW')}
                >
                  <div className={`filter-checkbox ${tempFilters.taskTypes.has('REVIEW') ? 'checked' : ''}`}>
                    {tempFilters.taskTypes.has('REVIEW') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">Review</span>
                </div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('taskTypes', 'APPROVAL')}
                >
                  <div className={`filter-checkbox ${tempFilters.taskTypes.has('APPROVAL') ? 'checked' : ''}`}>
                    {tempFilters.taskTypes.has('APPROVAL') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">Approval</span>
                </div>
                <div
                  className="filter-option"
                  onClick={() => handleFilterToggle('taskTypes', 'INPUT_REQUIRED')}
                >
                  <div className={`filter-checkbox ${tempFilters.taskTypes.has('INPUT_REQUIRED') ? 'checked' : ''}`}>
                    {tempFilters.taskTypes.has('INPUT_REQUIRED') && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <span className="filter-option-label">Input Required</span>
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>
                Clear All
              </button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({filterCount > 0 ? filterCount : getActiveFilterCount() || 2})
              </button>
            </div>
          </div>
        )}
        {loading ? (
          <div className="table-row" style={{ justifyContent: 'center', padding: '40px' }}>
            <span className="table-cell-text">Loading...</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="table-row" style={{ justifyContent: 'center', padding: '40px' }}>
            <span className="table-cell-text">No tasks found.</span>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="table-row">
              <div className="table-cell col-client">
                <span className="table-cell-client">{task.client_name}</span>
              </div>
              <div className="table-cell col-project">
                <span className="table-cell-text">{task.project_name}</span>
              </div>
              <div className="table-cell col-step">
                <span className="table-cell-text">{task.step_name}</span>
              </div>
              <div className="table-cell col-task">
                <div className="task-type-cell">
                  <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                  <span className="task-type-text">{formatTaskType(task.task_type)}</span>
                </div>
              </div>
              <div className="table-cell col-status">
                <div className="status-cell">
                  {task.status === 'COMPLETED' ? (
                    <div className="completed-badge">
                      <span>Completed</span>
                      <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                    </div>
                  ) : (
                    <button
                      className="mark-complete-btn"
                      onClick={() => handleComplete(task.id)}
                      disabled={completing === task.id}
                    >
                      <span>{completing === task.id ? 'Completing...' : 'Mark as Completed'}</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="table-cell col-actions" />
            </div>
          ))
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={handlePageSizeChange}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 2) }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              className={`pagination-btn ${pagination.page === p ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              <span>{p}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}