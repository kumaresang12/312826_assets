import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GroupedTasksResponse, GroupedTasksParams, Task } from '../types';
import { get_tasks_grouped, update_task_status } from '../api-client';

function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<GroupedTasksParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const loadData = async (params: GroupedTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_tasks_grouped(params);
      setData(result);
      if (result.clients.length > 0) {
        setExpandedClients(new Set([result.clients[0].client_name]));
        if (result.clients[0].projects.length > 0) {
          setExpandedProjects(new Set([`${result.clients[0].client_name}::${result.clients[0].projects[0].project_name}`]));
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
    const interval = setInterval(() => {
      loadData(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 500);
    setDebounce(timer);
  };

  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
            }))
          }))
        };
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const toggleClient = (clientName: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientName)) {
        next.delete(clientName);
      } else {
        next.add(clientName);
      }
      return next;
    });
  };

  const toggleProject = (clientName: string, projectName: string) => {
    const key = `${clientName}::${projectName}`;
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  if (loading && !data) {
    return <div className="worklist-page"><div className="worklist-loading">Loading tasks…</div></div>;
  }

  if (error) {
    return (
      <div className="worklist-page">
        <div className="worklist-error">
          <p className="worklist-error-text">{error}</p>
          <button className="worklist-error-btn" onClick={() => loadData(filters)}>Retry</button>
        </div>
      </div>
    );
  }

  const clients = data?.clients || [];

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search-wrap">
          <svg className="worklist-search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1"/>
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1"/>
          </svg>
          <input type="text" className="worklist-search" placeholder="Search clients, projects or steps..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <button className="worklist-filter-btn" aria-label="Filter">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M3 6h12M5 10h8M7 14h4" stroke="#75787A" strokeWidth="1"/>
          </svg>
        </button>
        <div className="worklist-view-toggle">
          <button className="worklist-view-toggle-btn" onClick={() => navigate('/worklist')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 8h12M2 12h12M2 4h12" stroke="#75787A" strokeWidth="1"/>
            </svg>
          </button>
          <div className="worklist-view-toggle-divider"></div>
          <button className="worklist-view-toggle-btn active" onClick={() => navigate('/worklist-grouped')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="11" width="4" height="4" stroke="#1B203C" strokeWidth="1"/>
              <rect x="11" y="11" width="4" height="4" stroke="#1B203C" strokeWidth="1"/>
              <rect x="6" y="1" width="4" height="4" stroke="#1B203C" strokeWidth="1"/>
              <path d="M3 8v3M8 5v3M13 8v3" stroke="#1B203C" strokeWidth="1"/>
            </svg>
          </button>
        </div>
      </div>
      {clients.length === 0 ? (
        <div className="worklist-empty">No tasks found</div>
      ) : (
        <div className="worklist-grouped-wrap">
          {clients.map(client => {
            const isClientExpanded = expandedClients.has(client.client_name);
            return (
              <div key={client.client_name} className="worklist-client-group">
                <button className="worklist-client-header" onClick={() => toggleClient(client.client_name)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: isClientExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}>
                    <path d="M4 6l4 4 4-4" stroke="#75787A" strokeWidth="1"/>
                  </svg>
                  <span className="worklist-client-name">{client.client_name}</span>
                  <span className="worklist-client-count">{client.projects.length} projects · {client.total_tasks} tasks</span>
                </button>
                {isClientExpanded && (
                  <div className="worklist-client-content">
                    {client.projects.map(project => {
                      const projectKey = `${client.client_name}::${project.project_name}`;
                      const isProjectExpanded = expandedProjects.has(projectKey);
                      return (
                        <div key={projectKey} className="worklist-project-group">
                          <button className="worklist-project-header" onClick={() => toggleProject(client.client_name, project.project_name)}>
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ transform: isProjectExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}>
                              <path d="M4 5l3 3 3-3" stroke="#75787A" strokeWidth="1"/>
                            </svg>
                            <span className="worklist-project-name">{project.project_name}</span>
                            <span className="worklist-project-count">{project.tasks.length} steps · {project.total_tasks} tasks</span>
                          </button>
                          {isProjectExpanded && (
                            <div className="worklist-project-content">
                              <div className="worklist-task-table-header">
                                <div className="worklist-task-table-header-cell step">Step</div>
                                <div className="worklist-task-table-header-cell task">Task</div>
                                <div className="worklist-task-table-header-cell status">Status</div>
                                <div className="worklist-task-table-header-cell actions"></div>
                              </div>
                              {project.tasks.map(task => {
                                const isUpdating = updatingTask === task.id;
                                const dotClass = task.task_type === 'Review' ? 'review' : task.task_type === 'Approval' ? 'approval' : 'input-required';
                                return (
                                  <div key={task.id} className="worklist-task-row">
                                    <div className="worklist-task-row-cell step">{task.step_name}</div>
                                    <div className="worklist-task-row-cell task">
                                      <div className="worklist-task-type">
                                        <div className={`worklist-task-type-dot ${dotClass}`}></div>
                                        <span>{task.task_type}</span>
                                      </div>
                                    </div>
                                    <div className="worklist-task-row-cell status">
                                      {task.status === 'completed' ? (
                                        <div className="worklist-status-badge completed">Completed</div>
                                      ) : (
                                        <button className="worklist-status-btn pending" onClick={() => handleStatusToggle(task)} disabled={isUpdating}>
                                          {isUpdating ? 'Updating…' : 'Mark as Completed'}
                                        </button>
                                      )}
                                    </div>
                                    <div className="worklist-task-row-cell actions">
                                      <button className="worklist-task-action-btn" aria-label="More actions">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                          <circle cx="8" cy="4" r="1" fill="#75787A"/>
                                          <circle cx="8" cy="8" r="1" fill="#75787A"/>
                                          <circle cx="8" cy="12" r="1" fill="#75787A"/>
                                        </svg>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          <div className="worklist-grouped-footer">
            <span className="worklist-pagination-text">{data?.total_tasks || 0} tasks across {clients.length} clients</span>
            <div className="worklist-pagination-size">
              <span className="worklist-pagination-text">Clients per page</span>
              <select className="worklist-pagination-size-select" defaultValue="10">
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorklistGroupedPage;