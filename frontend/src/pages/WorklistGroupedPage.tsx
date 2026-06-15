import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedParams } from '../api-client';
import type { ClientTaskGroup, WorklistTask } from '../types';

export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientTaskGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [params, setParams] = useState<WorklistGroupedParams>({
    clients_per_page: 10,
    page: 1
  });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const loadData = useCallback(async (currentParams: WorklistGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks_grouped(currentParams);
      setClients(res.clients);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(params);
  }, [params, loadData]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadData(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [params, loadData]);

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
      setParams(p => ({ ...p, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleClientsPerPageChange = (size: number) => {
    setParams(p => ({ ...p, clients_per_page: size, page: 1 }));
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const handleToggleStatus = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_worklist_task_status(task.id, { status: newStatus });
      setClients(prev => prev.map(client => ({
        ...client,
        projects: client.projects.map(project => ({
          ...project,
          tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        }))
      })));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const renderStatusButton = (task: WorklistTask) => {
    if (task.status === 'completed') {
      return (
        <button
          className="btn-completed"
          onClick={() => handleToggleStatus(task)}
          disabled={updatingId === task.id}
        >
          Completed
        </button>
      );
    }
    return (
      <button
        className="btn-mark-complete"
        onClick={() => handleToggleStatus(task)}
        disabled={updatingId === task.id}
      >
        {updatingId === task.id ? 'Updating…' : 'Mark as Completed'}
      </button>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="toolbar-btn">
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="grouped-worklist-wrapper">
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button onClick={() => loadData(params)}>Retry</button>
          </div>
        </div>
      ) : loading ? (
        <div className="grouped-worklist-wrapper">
          {[...Array(3)].map((_, i) => (
            <div key={i} style={{ padding: '16px' }}>
              <div className="loading-skeleton" style={{ height: '42px', marginBottom: '8px' }} />
              <div className="loading-skeleton" style={{ height: '37px', marginLeft: '28px', marginBottom: '8px' }} />
              <div className="loading-skeleton" style={{ height: '49px', marginLeft: '56px' }} />
            </div>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="grouped-worklist-wrapper">
          <div className="empty-state">No tasks found.</div>
        </div>
      ) : (
        <div className="grouped-worklist-wrapper">
          {clients.map(client => (
            <div key={client.client_id} className="client-accordion">
              <button
                className="client-accordion-header"
                onClick={() => toggleClient(client.client_id)}
              >
                <img
                  src={`${BASE}/icons/svg-51.svg`}
                  alt="Toggle"
                  className={`client-accordion-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}
                />
                <span className="client-accordion-name">{client.client_name}</span>
                <span className="client-accordion-meta">
                  {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
                </span>
              </button>
              <div className={`client-accordion-content ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}>
                {client.projects.map(project => (
                  <div key={project.project_id} className="project-accordion">
                    <button
                      className="project-accordion-header"
                      onClick={() => toggleProject(project.project_id)}
                    >
                      <img
                        src={`${BASE}/icons/svg-52.svg`}
                        alt="Toggle"
                        className={`project-accordion-icon ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}
                      />
                      <span className="project-accordion-name">{project.project_name}</span>
                      <span className="project-accordion-meta">
                        {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                      </span>
                    </button>
                    <div className={`project-accordion-content ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}>
                      <div className="grouped-table-header">
                        <span className="grouped-table-header-cell step">STEP</span>
                        <span className="grouped-table-header-cell task">TASK</span>
                        <span className="grouped-table-header-cell status">STATUS</span>
                        <span className="grouped-table-header-cell action"></span>
                      </div>
                      {project.tasks.map(task => (
                        <div key={task.id} className="grouped-task-row">
                          <div className="grouped-task-step">{task.step_name}</div>
                          <div className="grouped-task-type">
                            <span className={`grouped-task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                            <span className="grouped-task-type-text">{task.task_type}</span>
                          </div>
                          <div className="grouped-task-status">
                            {renderStatusButton(task)}
                          </div>
                          <div className="grouped-task-action"></div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="grouped-pagination">
        <span className="grouped-pagination-text">
          {totalTasks} task{totalTasks !== 1 ? 's' : ''} across {totalClients} client{totalClients !== 1 ? 's' : ''}
        </span>
        <div className="grouped-pagination-per-page">
          <span className="grouped-pagination-text">Clients per page</span>
          <select
            className="pagination-select"
            value={params.clients_per_page}
            onChange={e => handleClientsPerPageChange(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}