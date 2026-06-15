import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { GroupedWorklistResponse, ClientWorklistGroup, WorklistTask, TaskStatus, GroupedWorklistParams } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: GroupedWorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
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
    loadData({ clients_per_page: clientsPerPage });
  }, [clientsPerPage, loadData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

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

  const handleStatusToggle = async (task: WorklistTask) => {
    if (!data) return;
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingId(task.id);
    setData(prev => {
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
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
    } catch (e) {
      setData(prev => {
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
      setError((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'task-dot-review';
      case 'Approval': return 'task-dot-approval';
      case 'Input Required': return 'task-dot-input';
      default: return '';
    }
  };

  return (
    <div className="worklist-grouped-page">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="toolbar-btn">
          <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading && !data ? (
        <div className="loading-spinner">Loading tasks...</div>
      ) : !data || data.clients.length === 0 ? (
        <div className="empty-state">No tasks found.</div>
      ) : (
        <>
          <div className="grouped-table-container">
            {data.clients.map((client: ClientWorklistGroup) => (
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
                  <span className="client-name">{client.client_name}</span>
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
                                <div className="col-step">{task.step_name}</div>
                                <div className="col-task">
                                  <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                                  <span>{task.task_type}</span>
                                </div>
                                <div className="col-status">
                                  <button
                                    className={`status-btn ${task.status}`}
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingId === task.id}
                                  >
                                    {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                                  </button>
                                </div>
                                <div className="col-action">
                                  <button className="action-arrow-btn" style={{ opacity: 0 }}>
                                    <img src={`${BASE}/icons/svg-97.svg`} alt="" style={{ width: 16, height: 16 }} />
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
          <div className="pagination-bar-grouped">
            <div className="pagination-info-grouped">
              <span className="pagination-text">{data.total_tasks} tasks across {data.total_clients} clients</span>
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
      )}
    </div>
  );
}