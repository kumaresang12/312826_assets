import { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks_grouped, update_worklist_task_status, BASE } from '../api-client';
import type { WorklistGroupedResponse, WorklistClientGroup, WorklistGroupedParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistGroupedParams = {
        search: search || undefined,
        clients_per_page: clientsPerPage,
        page,
      };
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      const clientsExpanded: Record<string, boolean> = {};
      const projectsExpanded: Record<string, boolean> = {};
      response.clients.forEach(client => {
        clientsExpanded[client.client_id] = true;
        client.projects.forEach(project => {
          projectsExpanded[project.project_id] = true;
        });
      });
      setExpandedClients(clientsExpanded);
      setExpandedProjects(projectsExpanded);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, page, clientsPerPage]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleStatusToggle = async (taskId: string, currentStatus: TaskStatus) => {
    const newStatus: TaskStatus = currentStatus === 'Mark as Completed' ? 'Completed' : 'Mark as Completed';
    setUpdatingTaskId(taskId);
    try {
      await update_worklist_task_status(taskId, { status: newStatus });
      if (data) {
        const updatedClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task =>
              task.id === taskId ? { ...task, status: newStatus } : task
            ),
          })),
        }));
        setData({ ...data, clients: updatedClients });
      }
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleClientsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setClientsPerPage(Number(e.target.value));
    setPage(1);
  };

  const getTaskTypeColor = (taskType: string) => {
    if (taskType === 'Review') return '#59C0B7';
    if (taskType === 'Approval') return '#8C47D1';
    if (taskType === 'Input Required') return '#DD3C3C';
    return '#75787A';
  };

  const renderTaskRow = (task: { id: string; step_name: string; task_type: string; status: TaskStatus }) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">{task.step_name}</div>
      <div className="grouped-task-type">
        <span className="task-type-dot" style={{ background: getTaskTypeColor(task.task_type) }} />
        <span className="task-type-text">{task.task_type}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status === 'Completed' ? 'completed' : 'mark-completed'}`}
          onClick={() => handleStatusToggle(task.id, task.status)}
          disabled={updatingTaskId === task.id}
        >
          {updatingTaskId === task.id ? 'Updating…' : task.status === 'Completed' ? 'Completed' : 'Mark as Completed'}
        </button>
      </div>
    </div>
  );

  const renderProjectGroup = (project: WorklistClientGroup['projects'][0]) => (
    <div key={project.project_id} className="grouped-project">
      <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
        <img
          src={`${BASE}/icons/svg-52.svg`}
          alt="Expand"
          className="grouped-chevron"
          style={{ transform: expandedProjects[project.project_id] ? 'rotate(0deg)' : 'rotate(-90deg)' }}
        />
        <span className="grouped-project-name">{project.project_name}</span>
        <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expandedProjects[project.project_id] && (
        <div className="grouped-project-content">
          <div className="grouped-table-header">
            <div className="grouped-header-step">STEP</div>
            <div className="grouped-header-task">TASK</div>
            <div className="grouped-header-status">STATUS</div>
          </div>
          {project.tasks.map(task => renderTaskRow(task))}
        </div>
      )}
    </div>
  );

  const renderClientGroup = (client: WorklistClientGroup) => (
    <div key={client.client_id} className="grouped-client">
      <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
        <img
          src={`${BASE}/icons/svg-51.svg`}
          alt="Expand"
          className="grouped-chevron"
          style={{ transform: expandedClients[client.client_id] ? 'rotate(0deg)' : 'rotate(-90deg)' }}
        />
        <span className="grouped-client-name">{client.client_name}</span>
        <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.client_id] && (
        <div className="grouped-client-content">
          {client.projects.map(project => renderProjectGroup(project))}
        </div>
      )}
    </div>
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-input-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn" onClick={() => {}}>
          <img src={`${BASE}/icons/filter.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={loadData}>Retry</button>
        </div>
      ) : loading ? (
        <div className="grouped-container">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton-row" style={{ height: 42, marginBottom: 8, borderRadius: 8 }} />
          ))}
        </div>
      ) : data && data.clients.length === 0 ? (
        <div className="grouped-container">
          <div className="empty-state">
            <p className="empty-state-text">No tasks found.</p>
          </div>
        </div>
      ) : (
        <div className="grouped-container">
          {data?.clients.map(client => renderClientGroup(client))}
        </div>
      )}
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select className="pagination-select" value={clientsPerPage} onChange={handleClientsPerPageChange}>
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