import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, WorklistGroupedClient, WorklistGroupedProject, WorklistGroupedTask, WorklistGroupedParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPage, setClientsPage] = useState(1);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistGroupedParams = {
        search: search || undefined,
        clients_page: clientsPage,
        clients_per_page: clientsPerPage,
      };
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      if (response.clients.length > 0) {
        const allClientIds = new Set(response.clients.map(c => c.client_id));
        setExpandedClients(allClientIds);
        const allProjectIds = new Set<string>();
        response.clients.forEach(c => {
          c.projects.forEach(p => allProjectIds.add(p.project_id));
        });
        setExpandedProjects(allProjectIds);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, clientsPage, clientsPerPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setClientsPage(1);
    }, 300);
    setDebounceTimer(timer);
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

  const handleStatusToggle = async (task: WorklistGroupedTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t =>
                t.id === task.id ? { ...t, status: newStatus } : t
              ),
            })),
          })),
        };
      });
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const renderTaskRow = (task: WorklistGroupedTask) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">
        <span className="step-text">{task.step_name}</span>
      </div>
      <div className="grouped-task-type">
        <span className={`task-type-dot ${task.task_type}`} />
        <span className="task-type-label">{formatTaskType(task.task_type)}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status}`}
          onClick={() => handleStatusToggle(task)}
          disabled={updatingTask === task.id}
        >
          {updatingTask === task.id ? 'Updating...' : task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
        </button>
      </div>
    </div>
  );

  const renderProjectSection = (project: WorklistGroupedProject) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${BASE}/icons/svg-52.svg`}
            alt="Toggle"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-project-content">
            <div className="grouped-table-header">
              <div className="grouped-col-step">STEP</div>
              <div className="grouped-col-task">TASK</div>
              <div className="grouped-col-status">STATUS</div>
            </div>
            {project.tasks.map(renderTaskRow)}
          </div>
        )}
      </div>
    );
  };

  const renderClientSection = (client: WorklistGroupedClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${BASE}/icons/svg-51.svg`}
            alt="Toggle"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="grouped-client-content">
            {client.projects.map(renderProjectSection)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="main-container">
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-controls">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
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
            <div style={{ padding: 48 }}>
              {[...Array(5)].map((_, i) => (
                <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 1 }} />
              ))}
            </div>
          ) : error ? (
            <div className="error-state">
              <p>Unable to load tasks. Please try again.</p>
              <button onClick={loadData} style={{ marginTop: 12, padding: '8px 16px', cursor: 'pointer' }}>
                Retry
              </button>
            </div>
          ) : !data || data.clients.length === 0 ? (
            <div className="empty-state">
              <p>No tasks found.</p>
            </div>
          ) : (
            data.clients.map(renderClientSection)
          )}
        </div>
        {!loading && !error && data && data.clients.length > 0 && (
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                {data.total_tasks} tasks across {data.total_clients} clients
              </span>
              <div className="pagination-per-page">
                <span className="pagination-text">Clients per page</span>
                <select
                  className="pagination-select"
                  value={clientsPerPage}
                  onChange={(e) => {
                    setClientsPerPage(Number(e.target.value));
                    setClientsPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}