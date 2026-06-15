import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, ClientTaskGroup, WorklistTask, TaskStatus, WorklistGroupedParams } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: WorklistGroupedParams) => {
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
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'Mark as Completed' ? 'Completed' : 'Mark as Completed';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      if (data) {
        const updated = { ...data };
        updated.clients = updated.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setData(updated);
      }
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const getTaskIndicatorClass = (taskType: string) => {
    if (taskType === 'Review') return 'task-indicator review';
    if (taskType === 'Approval') return 'task-indicator approval';
    return 'task-indicator input-required';
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-row">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" aria-label="Filter">
          <img src={`${BASE}/icons/svg-49.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" aria-label="List view">
            <img src={`${BASE}/icons/svg-49.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" aria-label="Grouped view">
            <img src={`${BASE}/icons/svg-50.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="empty-state">
          <span className="empty-state-text" style={{ color: 'var(--color-error)' }}>Unable to load tasks. {error}</span>
          <button className="status-btn mark-completed" style={{ marginTop: 12 }} onClick={() => loadData({ search, clients_per_page: clientsPerPage })}>Retry</button>
        </div>
      ) : loading ? (
        <div className="grouped-table-wrapper">
          {[1, 2, 3].map(i => (
            <div key={i} className="client-accordion">
              <div className="client-header"><div className="loading-skeleton" style={{ width: 150, height: 21 }} /></div>
            </div>
          ))}
        </div>
      ) : !data || data.clients.length === 0 ? (
        <div className="grouped-table-wrapper">
          <div className="empty-state"><span className="empty-state-text">No tasks found.</span></div>
        </div>
      ) : (
        <div className="grouped-table-wrapper">
          {data.clients.map(client => (
            <ClientAccordion
              key={client.client_id}
              client={client}
              expanded={expandedClients.has(client.client_id)}
              onToggle={() => toggleClient(client.client_id)}
              expandedProjects={expandedProjects}
              onToggleProject={toggleProject}
              updatingId={updatingId}
              onStatusToggle={handleStatusToggle}
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))}
        </div>
      )}
      {!error && !loading && data && data.clients.length > 0 && (
        <div className="pagination-row">
          <div className="pagination-info">
            <span className="pagination-text">{data.total_tasks} tasks across {data.total_clients} clients</span>
            <div className="pagination-per-page">
              <span className="pagination-text">Clients per page</span>
              <select className="per-page-select" value={clientsPerPage} onChange={e => setClientsPerPage(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('error') || toast.includes('Unable') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}

interface ClientAccordionProps {
  client: ClientTaskGroup;
  expanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
  updatingId: string | null;
  onStatusToggle: (task: WorklistTask) => void;
  getTaskIndicatorClass: (type: string) => string;
}

function ClientAccordion({ client, expanded, onToggle, expandedProjects, onToggleProject, updatingId, onStatusToggle, getTaskIndicatorClass }: ClientAccordionProps) {
  return (
    <div className="client-accordion">
      <button className="client-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-51.svg`} alt="expand" className="accordion-chevron" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
        <span className="client-name">{client.client_name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expanded && (
        <div className="client-content">
          {client.projects.map(project => (
            <ProjectAccordion
              key={project.project_id}
              project={project}
              expanded={expandedProjects.has(project.project_id)}
              onToggle={() => onToggleProject(project.project_id)}
              updatingId={updatingId}
              onStatusToggle={onStatusToggle}
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectAccordionProps {
  project: { project_id: string; project_name: string; step_count: number; task_count: number; tasks: WorklistTask[] };
  expanded: boolean;
  onToggle: () => void;
  updatingId: string | null;
  onStatusToggle: (task: WorklistTask) => void;
  getTaskIndicatorClass: (type: string) => string;
}

function ProjectAccordion({ project, expanded, onToggle, updatingId, onStatusToggle, getTaskIndicatorClass }: ProjectAccordionProps) {
  return (
    <div className="project-accordion">
      <button className="project-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-52.svg`} alt="expand" className="accordion-chevron-sm" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
        <span className="project-name">{project.project_name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expanded && (
        <div className="project-content">
          <div className="task-table-header">
            <span className="task-col-step">STEP</span>
            <span className="task-col-task">TASK</span>
            <span className="task-col-status">STATUS</span>
          </div>
          {project.tasks.map(task => (
            <div key={task.id} className="task-row">
              <span className="task-col-step task-step-name">{task.step_name}</span>
              <span className="task-col-task">
                <span className={getTaskIndicatorClass(task.task_type)} />
                <span className="task-type-label">{task.task_type}</span>
              </span>
              <span className="task-col-status">
                {task.status === 'Completed' ? (
                  <button className="status-btn completed" onClick={() => onStatusToggle(task)} disabled={updatingId === task.id}>Completed</button>
                ) : (
                  <button className="status-btn mark-completed" onClick={() => onStatusToggle(task)} disabled={updatingId === task.id}>
                    {updatingId === task.id ? 'Updating...' : 'Mark as Completed'}
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}