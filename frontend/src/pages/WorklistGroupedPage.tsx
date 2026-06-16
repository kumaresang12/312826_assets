import { useState, useEffect, useCallback } from 'react';
import { list_tasks_grouped, complete_task, BASE } from '../api-client';
import type { TaskGroupedResponse, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<TaskGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [completing, setCompleting] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: { search?: string; clients_per_page?: number } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_tasks_grouped({
        search: params.search || undefined,
        clients_per_page: params.clients_per_page || clientsPerPage,
      });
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
  }, [clientsPerPage]);

  useEffect(() => {
    loadData({ search, clients_per_page: clientsPerPage });
  }, [clientsPerPage, loadData, search]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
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

  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      await complete_task(taskId);
      loadData({ search, clients_per_page: clientsPerPage });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'review';
      case 'approval': return 'approval';
      case 'input_required': return 'input-required';
      case 'completed': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-row">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/container-8.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn">
            <img src={`${BASE}/icons/button-63.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn">
              <img src={`${BASE}/icons/button-33.svg`} alt="List" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/button-34.svg`} alt="Grouped" />
            </button>
          </div>
        </div>
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <>
            <div className="grouped-table-wrapper">
              {data.clients.map((client) => (
                <div key={client.client_id} className="grouped-client">
                  <button
                    className="grouped-client-header"
                    onClick={() => toggleClient(client.client_id)}
                  >
                    <img
                      src={`${BASE}/icons/button-35.svg`}
                      alt="Toggle"
                      className={`grouped-chevron ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}
                    />
                    <span className="grouped-client-name">{client.client_name}</span>
                    <span className="grouped-client-meta">
                      {client.project_count} projects · {client.task_count} tasks
                    </span>
                  </button>
                  {expandedClients.has(client.client_id) && (
                    <div className="grouped-client-content">
                      {client.projects.map((project) => (
                        <div key={project.project_id} className="grouped-project">
                          <button
                            className="grouped-project-header"
                            onClick={() => toggleProject(project.project_id)}
                          >
                            <img
                              src={`${BASE}/icons/button-36.svg`}
                              alt="Toggle"
                              className={`grouped-chevron-sm ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}
                            />
                            <span className="grouped-project-name">{project.project_name}</span>
                            <span className="grouped-project-meta">
                              {project.step_count} steps · {project.task_count} tasks
                            </span>
                          </button>
                          {expandedProjects.has(project.project_id) && (
                            <div className="grouped-project-content">
                              <div className="grouped-table-header">
                                <div className="grouped-th-step">STEP</div>
                                <div className="grouped-th-task">TASK</div>
                                <div className="grouped-th-status">STATUS</div>
                                <div className="grouped-th-actions" />
                              </div>
                              {project.steps.map((step) =>
                                step.tasks.map((task) => (
                                  <div key={task.id} className="grouped-task-row">
                                    <div className="grouped-td-step">
                                      <span className="grouped-step-text">{step.step_name}</span>
                                    </div>
                                    <div className="grouped-td-task">
                                      <div className="status-badge">
                                        <span className={`status-dot ${getStatusClass(task.status)}`} />
                                        <span className="status-text">{getStatusLabel(task.status)}</span>
                                      </div>
                                    </div>
                                    <div className="grouped-td-status">
                                      {task.status === 'completed' ? (
                                        <div className="completed-badge">
                                          <span>Completed</span>
                                        </div>
                                      ) : (
                                        <button
                                          className="mark-completed-btn"
                                          onClick={() => handleComplete(task.id)}
                                          disabled={completing === task.id}
                                        >
                                          <span>{completing === task.id ? 'Completing...' : 'Mark as Completed'}</span>
                                        </button>
                                      )}
                                    </div>
                                    <div className="grouped-td-actions" />
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="pagination-row">
              <div className="pagination-info">
                <span className="pagination-text">
                  {data.total_tasks} tasks across {data.total_clients} clients
                </span>
                <div className="pagination-per-page">
                  <span className="pagination-text">Clients per page</span>
                  <select
                    className="pagination-select"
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
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </>
  );
}