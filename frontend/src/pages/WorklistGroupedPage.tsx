import { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks_grouped, update_worklist_task_status, BASE } from '../api-client';
import type { GroupedWorklistResponse, GroupedClient, GroupedProject, GroupedTask, GroupedWorklistParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPage, setClientsPage] = useState(1);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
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
    loadData({ clients_page: clientsPage, clients_per_page: clientsPerPage });
  }, [clientsPage, clientsPerPage, loadData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setClientsPage(1);
      loadData({ search, clients_page: 1, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadData({ search, clients_page: clientsPage, clients_per_page: clientsPerPage });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, clientsPage, clientsPerPage, loadData]);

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

  const handleStatusToggle = async (taskId: string, currentStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    const newStatus: TaskStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(taskId, { status: newStatus });
      if (data) {
        const updatedClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task =>
              task.id === taskId ? { ...task, status: newStatus } : task
            )
          }))
        }));
        setData({ ...data, clients: updatedClients });
      }
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task reverted to pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTaskId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const renderTask = (task: GroupedTask) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-cell step-cell">
        <span className="grouped-task-text">{task.step_name}</span>
      </div>
      <div className="grouped-task-cell task-cell">
        <span className={`task-type-indicator ${getTaskTypeClass(task.task_type)}`} />
        <span className="grouped-task-text">{task.task_type}</span>
      </div>
      <div className="grouped-task-cell status-cell">
        {task.status === 'pending' ? (
          <button
            className="status-btn pending"
            onClick={() => handleStatusToggle(task.id, task.status)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        ) : (
          <button
            className="status-btn completed"
            onClick={() => handleStatusToggle(task.id, task.status)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
          </button>
        )}
      </div>
    </div>
  );

  const renderProject = (project: GroupedProject) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${BASE}/icons/svg-52.svg`}
            alt=""
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-project-content">
            <div className="grouped-table-header">
              <div className="grouped-header-cell step-header">STEP</div>
              <div className="grouped-header-cell task-header">TASK</div>
              <div className="grouped-header-cell status-header">STATUS</div>
            </div>
            {project.tasks.map(renderTask)}
          </div>
        )}
      </div>
    );
  };

  const renderClient = (client: GroupedClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${BASE}/icons/svg-51.svg`}
            alt=""
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-client-content">
            {client.projects.map(renderProject)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      {error && (
        <div className="error-banner">
          <span className="error-banner-text">Unable to load tasks. {error}</span>
          <button className="error-banner-btn" onClick={() => loadData({ search, clients_page: clientsPage, clients_per_page: clientsPerPage })}>Retry</button>
        </div>
      )}
      <div className="worklist-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" title="Filters">
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" title="List view">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" title="Grouped view">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped" />
          </button>
        </div>
      </div>
      <div className="worklist-grouped-container">
        {loading ? (
          <div className="loading-skeleton">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="skeleton-row">
                <div className="skeleton-cell" style={{ width: '100%', height: 42 }} />
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        ) : (
          data.clients.map(renderClient)
        )}
      </div>
      <div className="worklist-pagination grouped-pagination">
        <div className="pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="pagination-select"
              value={clientsPerPage}
              onChange={e => { setClientsPerPage(Number(e.target.value)); setClientsPage(1); }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}