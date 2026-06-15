import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_task_status } from '../api-client';
import type { WorklistGroupedResponse, WorklistGroupedClient, WorklistGroupedProject, WorklistTask, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_worklist_tasks_grouped({
        search: search || undefined,
        clients_per_page: clientsPerPage
      });
      setData(response);
      const clientMap: Record<string, boolean> = {};
      const projectMap: Record<string, boolean> = {};
      response.clients.forEach(client => {
        clientMap[client.client_id] = true;
        client.projects.forEach(project => {
          projectMap[project.project_id] = true;
        });
      });
      setExpandedClients(clientMap);
      setExpandedProjects(projectMap);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, clientsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadData();
    }, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData();
    }, 300);
    setDebounceTimer(timer);
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTaskId(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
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
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTaskId(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-cell grouped-task-step">{task.step_name}</div>
      <div className="grouped-task-cell grouped-task-type">
        <span className={`task-dot ${task.task_type}`} />
        <span className="task-label">{getTaskTypeLabel(task.task_type)}</span>
      </div>
      <div className="grouped-task-cell grouped-task-status">
        {task.status === 'completed' ? (
          <button
            className="status-btn completed"
            onClick={() => handleStatusToggle(task)}
            disabled={updatingTaskId === task.id}
          >
            Completed
          </button>
        ) : (
          <button
            className="status-btn pending"
            onClick={() => handleStatusToggle(task)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="grouped-task-cell grouped-task-action" />
    </div>
  );

  const renderProject = (project: WorklistGroupedProject) => {
    const isExpanded = expandedProjects[project.project_id];
    return (
      <div key={project.project_id} className="grouped-project">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img src={`${BASE}/icons/svg-52.svg`} alt="" className="grouped-chevron" style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-project-content">
            <div className="grouped-table-header">
              <div className="grouped-header-cell grouped-header-step">STEP</div>
              <div className="grouped-header-cell grouped-header-task">TASK</div>
              <div className="grouped-header-cell grouped-header-status">STATUS</div>
              <div className="grouped-header-cell grouped-header-action" />
            </div>
            {project.tasks.map(task => renderTaskRow(task))}
          </div>
        )}
      </div>
    );
  };

  const renderClient = (client: WorklistGroupedClient) => {
    const isExpanded = expandedClients[client.client_id];
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img src={`${BASE}/icons/svg-51.svg`} alt="" className="grouped-chevron" style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-client-content">
            {client.projects.map(project => renderProject(project))}
          </div>
        )}
      </div>
    );
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. {error}</p>
          <button className="retry-btn" onClick={loadData}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn">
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
      <div className="grouped-container">
        {loading ? (
          <div className="grouped-loading">
            {[1, 2, 3].map(i => (
              <div key={i} className="grouped-client-skeleton">
                <div className="loading-skeleton" style={{ width: '100%', height: 42 }} />
                <div className="loading-skeleton" style={{ width: '100%', height: 120, marginTop: 8 }} />
              </div>
            ))}
          </div>
        ) : data && data.clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found.</p>
          </div>
        ) : (
          data?.clients.map(client => renderClient(client))
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="per-page-select"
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
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}