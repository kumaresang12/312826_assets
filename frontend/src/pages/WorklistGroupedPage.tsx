import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, ClientGroup, ProjectGroup, WorklistTask, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { search?: string; page?: number; clients_per_page?: number } = {
        page,
        clients_per_page: clientsPerPage,
      };
      if (search) params.search = search;
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, clientsPerPage, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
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

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      if (data) {
        const updatedClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setData({ ...data, clients: updatedClients });
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">
        <span className="step-text">{task.step_name}</span>
      </div>
      <div className="grouped-task-type">
        <span className={`task-dot ${task.task_type}`} />
        <span className="task-label">{formatTaskType(task.task_type)}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status}`}
          onClick={() => handleStatusToggle(task)}
          disabled={updatingId === task.id}
        >
          {task.status === 'completed' ? 'Completed' : (updatingId === task.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      </div>
    </div>
  );

  const renderProject = (project: ProjectGroup) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${BASE}/icons/svg-52.svg`}
            alt="toggle"
            className={`project-chevron ${isExpanded ? '' : 'collapsed'}`}
            style={{ width: 14, height: 14 }}
          />
          <span className="project-name-text">{project.project_name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <>
            <div className="grouped-table-header">
              <div className="grouped-col-step"><span className="col-label">STEP</span></div>
              <div className="grouped-col-task"><span className="col-label">TASK</span></div>
              <div className="grouped-col-status"><span className="col-label">STATUS</span></div>
            </div>
            {project.tasks.map(renderTaskRow)}
          </>
        )}
      </div>
    );
  };

  const renderClient = (client: ClientGroup) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${BASE}/icons/svg-51.svg`}
            alt="toggle"
            className={`client-chevron ${isExpanded ? '' : 'collapsed'}`}
            style={{ width: 16, height: 16 }}
          />
          <span className="client-name-text">{client.client_name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && client.projects.map(renderProject)}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={() => {}}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" className="filter-icon" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="list" className="view-btn-icon" />
          </button>
          <div className="view-divider" />
          <button className="view-btn active" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-50.svg`} alt="grouped" className="view-btn-icon" />
          </button>
        </div>
      </div>
      <div className="grouped-worklist-container">
        {loading && (
          <div className="loading-skeleton">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="skeleton-row">
                <div className="skeleton-cell" style={{ width: '100%', height: 42 }} />
              </div>
            ))}
          </div>
        )}
        {error && (
          <div className="error-message">
            <p>Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={loadData}>Retry</button>
          </div>
        )}
        {!loading && !error && data && data.clients.length === 0 && (
          <div className="empty-state">
            <p>No tasks pending</p>
          </div>
        )}
        {!loading && !error && data && data.clients.map(renderClient)}
      </div>
      {!loading && !error && data && data.clients.length > 0 && (
        <div className="grouped-pagination-footer">
          <div className="grouped-pagination-info">
            <span className="pagination-text">{data.total_tasks} tasks across {data.total_clients} clients</span>
            <div className="page-size-select">
              <span className="pagination-text">Clients per page</span>
              <select
                className="page-size-dropdown"
                value={clientsPerPage}
                onChange={(e) => { setClientsPerPage(Number(e.target.value)); setPage(1); }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}