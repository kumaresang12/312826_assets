import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, GroupedTasksParams, ClientGroup, ProjectGroup, Task, TaskType, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<GroupedTasksParams>({ page: 1, page_size: 10 });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const loadData = useCallback(async (params: GroupedTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped(params);
      setData(response);
      const clientNames = new Set(response.clients.map(c => c.client_name));
      setExpandedClients(clientNames);
      const projectKeys = new Set<string>();
      response.clients.forEach(c => {
        c.projects.forEach(p => {
          projectKeys.add(`${c.client_name}:${p.project_name}`);
        });
      });
      setExpandedProjects(projectKeys);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [loadData, filters]);

  useEffect(() => {
    const interval = setInterval(() => { loadData(filters); }, 60000);
    return () => clearInterval(interval);
  }, [loadData, filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };

  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_task_status(task.id, { status: newStatus });
      setToast(`Task marked as ${newStatus}`);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleClient = (clientName: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientName)) next.delete(clientName);
      else next.add(clientName);
      return next;
    });
  };

  const toggleProject = (clientName: string, projectName: string) => {
    const key = `${clientName}:${projectName}`;
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const getTaskTypeClass = (taskType: TaskType): string => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  if (error) {
    return (
      <div className="main-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadData(filters)}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-48.svg" alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" title="Filter">
          <img src="/icons/svg-1.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')} title="List view">
            <img src="/icons/svg-49.svg" alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" title="Grouped view">
            <img src="/icons/svg-50.svg" alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="grouped-container">
        {loading ? (
          <div className="grouped-loading">
            {[1, 2, 3].map(i => <div key={i} className="skeleton-row loading-skeleton" style={{ height: 42, marginBottom: 8 }} />)}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</p>
          </div>
        ) : (
          data.clients.map((client: ClientGroup) => (
            <div key={client.client_name} className="client-group">
              <button className="client-header" onClick={() => toggleClient(client.client_name)}>
                <img src="/icons/svg-51.svg" alt="Toggle" style={{ width: 16, height: 16, transform: expandedClients.has(client.client_name) ? 'rotate(0)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
              </button>
              {expandedClients.has(client.client_name) && (
                <div className="client-content">
                  {client.projects.map((project: ProjectGroup) => {
                    const projectKey = `${client.client_name}:${project.project_name}`;
                    const isProjectExpanded = expandedProjects.has(projectKey);
                    return (
                      <div key={project.project_name} className="project-group">
                        <button className="project-header" onClick={() => toggleProject(client.client_name, project.project_name)}>
                          <img src="/icons/svg-52.svg" alt="Toggle" style={{ width: 14, height: 14, transform: isProjectExpanded ? 'rotate(0)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                          <span className="project-name">{project.project_name}</span>
                          <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                        </button>
                        {isProjectExpanded && (
                          <div className="project-content">
                            <div className="task-list-header">
                              <span className="task-col-step">STEP</span>
                              <span className="task-col-type">TASK</span>
                              <span className="task-col-status">STATUS</span>
                              <span className="task-col-action"></span>
                            </div>
                            {project.tasks.map((task: Task) => (
                              <div key={task.id} className="task-row">
                                <span className="task-col-step task-step-name">{task.step_name}</span>
                                <span className="task-col-type">
                                  <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                                  <span className="task-type-label">{task.task_type}</span>
                                </span>
                                <span className="task-col-status">
                                  <button
                                    className={`status-btn ${task.status}`}
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingId === task.id}
                                  >
                                    {task.status === 'completed' ? 'Completed' : (updatingId === task.id ? 'Updating...' : 'Mark as Completed')}
                                  </button>
                                </span>
                                <span className="task-col-action">
                                  <button className="row-action-btn grouped-action" title="Go to step">
                                    <img src="/icons/svg-20.svg" alt="Arrow" style={{ width: 16, height: 16, filter: 'brightness(0) invert(1)' }} />
                                  </button>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <div className="grouped-pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="page-size-select">
            <span className="pagination-text">Clients per page</span>
            <div className="clients-dropdown-wrapper">
              <select
                className="clients-dropdown"
                value={filters.page_size || 10}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src="/icons/image-1.svg" alt="Dropdown" className="dropdown-icon" style={{ width: 12, height: 12 }} />
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}