import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks_grouped, complete_task } from '../api-client';
import type { TaskGroupedResponse, TaskGroupedClient, Task } from '../types';
interface GroupedParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  clients_per_page?: number;
}
export default function WorklistGroupedPage() {
  const [data, setData] = useState<TaskGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [completing, setCompleting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: GroupedParams) => {
    setLoading(true);
    try {
      const response = await get_tasks_grouped(params);
      setData(response);
      if (response.clients.length > 0) {
        const allClientIds = new Set(response.clients.map(c => c.id));
        setExpandedClients(allClientIds);
        const allProjectIds = new Set<string>();
        response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.id)));
        setExpandedProjects(allProjectIds);
      }
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData({ clients_per_page: clientsPerPage });
  }, []);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleClientsPerPageChange = (size: number) => {
    setClientsPerPage(size);
    loadData({ search, clients_per_page: size });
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
      setToast({ message: 'Task marked as completed' });
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setCompleting(null);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const getStatusDotClass = (status: string) => {
    switch (status) {
      case 'review': return 'status-dot-review';
      case 'approval': return 'status-dot-approval';
      case 'input_required': return 'status-dot-input';
      case 'completed': return 'status-dot-completed';
      default: return '';
    }
  };
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };
  const renderTask = (task: Task) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">
        <span className="grouped-task-step-text">{task.title}</span>
      </div>
      <div className="grouped-task-type">
        <span className={`grouped-status-dot ${getStatusDotClass(task.status)}`} />
        <span className="grouped-task-type-text">{getStatusLabel(task.status)}</span>
      </div>
      <div className="grouped-task-status">
        {task.status === 'completed' ? (
          <div className="grouped-btn-completed">
            <span className="grouped-btn-completed-text">Completed</span>
          </div>
        ) : (
          <button
            className="grouped-btn-mark"
            onClick={() => handleComplete(task.id)}
            disabled={completing === task.id}
          >
            {completing === task.id ? 'Completing…' : 'Mark as Completed'}
          </button>
        )}
      </div>
    </div>
  );
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <button className="toolbar-btn" onClick={() => {}}>
          <img src={`${BASE}/icons/svg-49.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-50.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div className="grouped-container">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="grouped-skeleton">
              <div className="skeleton-cell loading-skeleton" style={{ width: '100%', height: 42 }} />
            </div>
          ))
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found.</p>
          </div>
        ) : (
          data.clients.map(client => (
            <div key={client.id} className="grouped-client">
              <button className="grouped-client-header" onClick={() => toggleClient(client.id)}>
                <img
                  src={`${BASE}/icons/svg-51.svg`}
                  alt="toggle"
                  className={`grouped-chevron ${expandedClients.has(client.id) ? '' : 'collapsed'}`}
                />
                <span className="grouped-client-name">{client.name}</span>
                <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.id) && client.projects.map(project => (
                <div key={project.id} className="grouped-project">
                  <button className="grouped-project-header" onClick={() => toggleProject(project.id)}>
                    <img
                      src={`${BASE}/icons/svg-52.svg`}
                      alt="toggle"
                      className={`grouped-chevron-sm ${expandedProjects.has(project.id) ? '' : 'collapsed'}`}
                    />
                    <span className="grouped-project-name">{project.name}</span>
                    <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                  </button>
                  {expandedProjects.has(project.id) && (
                    <>
                      <div className="grouped-table-header">
                        <div className="grouped-col-step"><span className="grouped-header-text">STEP</span></div>
                        <div className="grouped-col-task"><span className="grouped-header-text">TASK</span></div>
                        <div className="grouped-col-status"><span className="grouped-header-text">STATUS</span></div>
                      </div>
                      {project.tasks.map(task => renderTask(task))}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
      </div>
      <div className="grouped-footer-row">
        <div className="grouped-footer-info">
          <span className="grouped-footer-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="grouped-page-size">
            <span className="grouped-footer-text">Clients per page</span>
            <div className="grouped-select-wrapper">
              <select
                className="grouped-select"
                value={clientsPerPage}
                onChange={(e) => handleClientsPerPageChange(Number(e.target.value))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="grouped-select-icon" />
            </div>
          </div>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && (
        <div className={`toast ${toast.error ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}