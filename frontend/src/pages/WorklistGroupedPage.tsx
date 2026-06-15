import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, ClientTaskGroup, ProjectTaskGroup, WorklistTask, WorklistGroupedParams, TaskType, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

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
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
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
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task reverted to pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const getTaskIndicatorClass = (taskType: TaskType) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadData({ search, clients_per_page: clientsPerPage })}>Retry</button>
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
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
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
            {[1, 2, 3].map(i => (
              <div key={i} className="grouped-client-skeleton">
                <div className="loading-skeleton" style={{ height: 42, width: '100%', marginBottom: 8 }} />
                <div className="loading-skeleton" style={{ height: 37, width: '100%', marginLeft: 28, marginBottom: 4 }} />
                <div className="loading-skeleton" style={{ height: 48, width: '100%', marginLeft: 56 }} />
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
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
              getTaskIndicatorClass={getTaskIndicatorClass}
            />
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

interface ClientAccordionProps {
  client: ClientTaskGroup;
  expanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (id: string) => void;
  onStatusToggle: (task: WorklistTask) => void;
  updatingTask: string | null;
  getTaskIndicatorClass: (type: TaskType) => string;
}

function ClientAccordion({ client, expanded, onToggle, expandedProjects, onToggleProject, onStatusToggle, updatingTask, getTaskIndicatorClass }: ClientAccordionProps) {
  return (
    <div className="client-accordion">
      <button className="client-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-51.svg`} alt="" className="accordion-chevron" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
        <span className="client-name">{client.client_name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expanded && client.projects.map(project => (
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
  );
}

interface ProjectAccordionProps {
  project: ProjectTaskGroup;
  expanded: boolean;
  onToggle: () => void;
  onStatusToggle: (task: WorklistTask) => void;
  updatingTask: string | null;
  getTaskIndicatorClass: (type: TaskType) => string;
}

function ProjectAccordion({ project, expanded, onToggle, onStatusToggle, updatingTask, getTaskIndicatorClass }: ProjectAccordionProps) {
  return (
    <div className="project-accordion">
      <button className="project-header" onClick={onToggle}>
        <img src={`${BASE}/icons/svg-52.svg`} alt="" className="accordion-chevron-sm" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
        <span className="project-name">{project.project_name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expanded && (
        <div className="task-table">
          <div className="task-table-header">
            <div className="task-col-step">STEP</div>
            <div className="task-col-task">TASK</div>
            <div className="task-col-status">STATUS</div>
          </div>
          {project.tasks.map(task => (
            <div key={task.id} className="task-row">
              <div className="task-col-step">
                <span className="task-step-name">{task.step_name}</span>
              </div>
              <div className="task-col-task">
                <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                <span className="task-label">{task.task_type}</span>
              </div>
              <div className="task-col-status">
                {task.status === 'Completed' ? (
                  <button
                    className="status-btn completed"
                    onClick={() => onStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    Completed
                  </button>
                ) : (
                  <button
                    className="status-btn pending"
                    onClick={() => onStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}