import { useState, useEffect } from 'react';
import { BASE, get_tasks_grouped, complete_task } from '../api-client';
import type { GroupedTasksResponse, GroupedTasksParams, TaskStatus } from '../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  review: 'Review',
  approval: 'Approval',
  input_required: 'Input Required',
  completed: 'Completed'
};

export default function WorklistGroupedPage() {
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: GroupedTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped(params);
      setData(response);
      const allClients = new Set(response.clients.map(c => c.client_id));
      const allProjects = new Set(response.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClients);
      setExpandedProjects(allProjects);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData({ search, clients_per_page: clientsPerPage });
  }, [clientsPerPage]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      await complete_task(taskId);
      loadData({ search, clients_per_page: clientsPerPage });
      setToast('Task marked as completed');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setCompleting(null);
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

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="toolbar-btn">
          <img src={`${BASE}/icons/svg-49.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-49.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      <div className="grouped-table-container">
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : error ? (
          <div className="empty-state">
            <span className="empty-state-text">{error}</span>
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        ) : (
          data.clients.map(client => (
            <div key={client.client_id} className="client-group">
              <button className="client-header" onClick={() => toggleClient(client.client_id)}>
                <img
                  src={`${BASE}/icons/svg-51.svg`}
                  alt="toggle"
                  className={`accordion-icon ${expandedClients.has(client.client_id) ? '' : 'collapsed'}`}
                />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.client_id) && client.projects.map(project => (
                <div key={project.project_id} className="project-group">
                  <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                    <img
                      src={`${BASE}/icons/svg-52.svg`}
                      alt="toggle"
                      className={`accordion-icon-sm ${expandedProjects.has(project.project_id) ? '' : 'collapsed'}`}
                    />
                    <span className="project-name">{project.project_name}</span>
                    <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                  </button>
                  {expandedProjects.has(project.project_id) && (
                    <>
                      <div className="task-table-header">
                        <div className="task-col-step">STEP</div>
                        <div className="task-col-task">TASK</div>
                        <div className="task-col-status">STATUS</div>
                        <div className="task-col-action"></div>
                      </div>
                      {project.tasks.map(task => (
                        <div key={task.id} className="task-row">
                          <div className="task-col-step">
                            <span className="task-step-name">{task.step_name}</span>
                          </div>
                          <div className="task-col-task">
                            <div className="status-badge">
                              <span className={`status-dot ${task.status}`} />
                              <span className="status-text">{STATUS_LABELS[task.status]}</span>
                            </div>
                          </div>
                          <div className="task-col-status">
                            {task.status === 'completed' ? (
                              <span className="btn-completed">Completed</span>
                            ) : (
                              <button
                                className="btn-mark-complete"
                                onClick={() => handleComplete(task.id)}
                                disabled={completing === task.id}
                              >
                                {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                              </button>
                            )}
                          </div>
                          <div className="task-col-action"></div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="pagination-select"
              value={clientsPerPage}
              onChange={e => setClientsPerPage(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}