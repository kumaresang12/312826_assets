import { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks_grouped, update_worklist_task_status, BASE } from '../api-client';
import type { WorklistGroupedResponse, ClientGroupTasks, ProjectGroupTasks, WorklistTaskResponse, WorklistGroupedParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = useCallback(async (params: WorklistGroupedParams) => {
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
    loadTasks({ search, clients_per_page: clientsPerPage });
  }, [loadTasks, clientsPerPage]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({ search, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({ search, clients_per_page: clientsPerPage });
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks, search, clientsPerPage]);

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

  const handleStatusToggle = async (task: WorklistTaskResponse) => {
    setUpdatingTask(task.id);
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
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskIndicatorClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  if (error) {
    return (
      <div className="worklist-page">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadTasks({ search, clients_per_page: clientsPerPage })}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider"></div>
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="worklist-grouped-container">
        {loading ? (
          <div className="loading-grouped">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="loading-client-skeleton">
                <div className="loading-skeleton" style={{ height: 42 }}></div>
                <div className="loading-skeleton" style={{ height: 37, marginLeft: 28 }}></div>
                <div className="loading-skeleton" style={{ height: 49, marginLeft: 56 }}></div>
                <div className="loading-skeleton" style={{ height: 49, marginLeft: 56 }}></div>
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          data.clients.map((client) => (
            <ClientAccordion
              key={client.client_id}
              client={client}
              expanded={expandedClients.has(client.client_id)}
              onToggle={() => toggleClient(client.client_id)}
              expandedProjects={expandedProjects}
              onToggleProject={toggleProject}
              onStatusToggle={handleStatusToggle}
              updatingTask={updatingTask}
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))
        )}
      </div>
      <div className="worklist-pagination-grouped">
        <div className="pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="page-size-container">
            <span className="pagination-text">Clients per page</span>
            <select
              className="page-size-select"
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
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}

interface ClientAccordionProps {
  client: ClientGroupTasks;
  expanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (projectId: string) => void;
  onStatusToggle: (task: WorklistTaskResponse) => void;
  updatingTask: string | null;
  getTaskIndicatorClass: (taskType: string) => string;
}

function ClientAccordion({ client, expanded, onToggle, expandedProjects, onToggleProject, onStatusToggle, updatingTask, getTaskIndicatorClass }: ClientAccordionProps) {
  return (
    <div className="client-accordion">
      <button className="client-accordion-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-51.svg`} alt="" className={`accordion-chevron ${expanded ? '' : 'collapsed'}`} />
        <span className="client-name">{client.client_name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expanded && (
        <div className="client-accordion-content">
          {client.projects.map((project) => (
            <ProjectAccordion
              key={project.project_id}
              project={project}
              expanded={expandedProjects.has(project.project_id)}
              onToggle={() => onToggleProject(project.project_id)}
              onStatusToggle={onStatusToggle}
              updatingTask={updatingTask}
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectAccordionProps {
  project: ProjectGroupTasks;
  expanded: boolean;
  onToggle: () => void;
  onStatusToggle: (task: WorklistTaskResponse) => void;
  updatingTask: string | null;
  getTaskIndicatorClass: (taskType: string) => string;
}

function ProjectAccordion({ project, expanded, onToggle, onStatusToggle, updatingTask, getTaskIndicatorClass }: ProjectAccordionProps) {
  return (
    <div className="project-accordion">
      <button className="project-accordion-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-52.svg`} alt="" className={`accordion-chevron-sm ${expanded ? '' : 'collapsed'}`} />
        <span className="project-name">{project.project_name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expanded && (
        <div className="project-accordion-content">
          <div className="task-table-header">
            <span className="task-col-step">STEP</span>
            <span className="task-col-task">TASK</span>
            <span className="task-col-status">STATUS</span>
          </div>
          {project.tasks.map((task) => (
            <div key={task.id} className="task-row">
              <span className="task-col-step task-step-name">{task.step_name}</span>
              <span className="task-col-task">
                <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`}></span>
                <span className="task-type-label">{task.task_type}</span>
              </span>
              <span className="task-col-status">
                <button
                  className={`status-btn ${task.status}`}
                  onClick={() => onStatusToggle(task)}
                  disabled={updatingTask === task.id}
                >
                  {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}