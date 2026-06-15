import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, WorklistGroupedClient, WorklistGroupedProject, WorklistTask, WorklistGroupedParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks_grouped(params);
      setData(res);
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
    loadData({ clients_per_page: clientsPerPage });
  }, [loadData, clientsPerPage]);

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

  const handleStatusToggle = async (task: WorklistTask) => {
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
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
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

  if (error && !loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <span className="error-state-text">Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={() => loadData({ search, clients_per_page: clientsPerPage })}>Retry</button>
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
      <div className="toolbar">
        <div className="search-input-wrapper">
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
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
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
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="grouped-client-skeleton">
                <div className="loading-skeleton" style={{ height: 42, width: '100%', marginBottom: 8 }} />
                <div className="loading-skeleton" style={{ height: 120, width: '100%' }} />
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
          </div>
        ) : (
          data.clients.map(client => (
            <ClientAccordion
              key={client.client_id}
              client={client}
              expanded={expandedClients.has(client.client_id)}
              onToggle={() => toggleClient(client.client_id)}
              expandedProjects={expandedProjects}
              onToggleProject={toggleProject}
              onStatusToggle={handleStatusToggle}
              updatingTask={updatingTask}
              getTaskTypeLabel={getTaskTypeLabel}
            />
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <div className="pagination-info">
          <span className="pagination-text">
            {data ? `${data.total_tasks} tasks across ${data.total_clients} clients` : ''}
          </span>
          <div className="page-size-selector">
            <span className="pagination-text">Clients per page</span>
            <select
              className="page-size-select"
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

interface ClientAccordionProps {
  client: WorklistGroupedClient;
  expanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
  onStatusToggle: (task: WorklistTask) => void;
  updatingTask: string | null;
  getTaskTypeLabel: (type: string) => string;
}

function ClientAccordion({
  client,
  expanded,
  onToggle,
  expandedProjects,
  onToggleProject,
  onStatusToggle,
  updatingTask,
  getTaskTypeLabel
}: ClientAccordionProps) {
  return (
    <div className="client-accordion">
      <button className="client-header" onClick={onToggle}>
        <img
          src={`${BASE}/icons/svg-51.svg`}
          alt="Toggle"
          className={`accordion-icon ${expanded ? 'expanded' : ''}`}
          style={{ width: 16, height: 16 }}
        />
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
              onStatusToggle={onStatusToggle}
              updatingTask={updatingTask}
              getTaskTypeLabel={getTaskTypeLabel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectAccordionProps {
  project: WorklistGroupedProject;
  expanded: boolean;
  onToggle: () => void;
  onStatusToggle: (task: WorklistTask) => void;
  updatingTask: string | null;
  getTaskTypeLabel: (type: string) => string;
}

function ProjectAccordion({
  project,
  expanded,
  onToggle,
  onStatusToggle,
  updatingTask,
  getTaskTypeLabel
}: ProjectAccordionProps) {
  return (
    <div className="project-accordion">
      <button className="project-header" onClick={onToggle}>
        <img
          src={`${BASE}/icons/svg-52.svg`}
          alt="Toggle"
          className={`accordion-icon ${expanded ? 'expanded' : ''}`}
          style={{ width: 14, height: 14 }}
        />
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
                <span className={`task-badge-dot ${task.task_type}`} />
                <span className="task-type-label">{getTaskTypeLabel(task.task_type)}</span>
              </span>
              <span className="task-col-status">
                <button
                  className={`status-btn ${task.status}`}
                  onClick={() => onStatusToggle(task)}
                  disabled={updatingTask === task.id}
                >
                  {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating…' : 'Mark as Completed')}
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}