import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_grouped, toggle_task_completion } from '../api-client';
import type { WorklistGroupedResponse, ClientGroup, ProjectGroup, WorklistTask } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [togglingTask, setTogglingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { search?: string; clients_per_page?: number } = {
        clients_per_page: clientsPerPage
      };
      if (search.trim()) {
        params.search = search.trim();
      }
      const response = await get_worklist_grouped(params);
      setData(response);
      const allClients = new Set(response.clients.map((c) => c.client_id));
      const allProjects = new Set<string>();
      response.clients.forEach((c) => {
        c.projects.forEach((p) => {
          allProjects.add(`${c.client_id}-${p.project_id}`);
        });
      });
      setExpandedClients(allClients);
      setExpandedProjects(allProjects);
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

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {}, 300);
    setDebounce(t);
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const toggleProject = (clientId: string, projectId: string) => {
    const key = `${clientId}-${projectId}`;
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleToggleComplete = async (task: WorklistTask, clientId: string, projectId: string) => {
    if (togglingTask) return;
    setTogglingTask(task.id);
    const newCompleted = task.status !== 'completed';
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clients: prev.clients.map((c) => {
          if (c.client_id !== clientId) return c;
          return {
            ...c,
            projects: c.projects.map((p) => {
              if (p.project_id !== projectId) return p;
              return {
                ...p,
                tasks: p.tasks.map((t) =>
                  t.id === task.id ? { ...t, status: newCompleted ? 'completed' : 'pending' } : t
                )
              };
            })
          };
        })
      } as WorklistGroupedResponse;
    });
    try {
      await toggle_task_completion(task.id, { completed: newCompleted });
      setToast(newCompleted ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map((c) => {
            if (c.client_id !== clientId) return c;
            return {
              ...c,
              projects: c.projects.map((p) => {
                if (p.project_id !== projectId) return p;
                return {
                  ...p,
                  tasks: p.tasks.map((t) =>
                    t.id === task.id ? { ...t, status: task.status } : t
                  )
                };
              })
            };
          })
        } as WorklistGroupedResponse;
      });
      setToast((e as Error).message);
    } finally {
      setTogglingTask(null);
    }
  };

  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review':
        return 'review';
      case 'Approval':
        return 'approval';
      case 'Input Required':
        return 'input-required';
      default:
        return '';
    }
  };

  const renderTaskRow = (task: WorklistTask, clientId: string, projectId: string) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">
        <span className="grouped-task-step-text">{task.step_name}</span>
      </div>
      <div className="grouped-task-type">
        <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
        <span className="task-label">{task.task_type}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status === 'completed' ? 'completed' : 'pending'}`}
          onClick={() => handleToggleComplete(task, clientId, projectId)}
          disabled={togglingTask === task.id}
        >
          {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
        </button>
      </div>
    </div>
  );

  const renderProjectHeader = () => (
    <div className="grouped-table-header">
      <div className="grouped-header-step">STEP</div>
      <div className="grouped-header-task">TASK</div>
      <div className="grouped-header-status">STATUS</div>
    </div>
  );

  const renderProject = (project: ProjectGroup, client: ClientGroup) => {
    const isExpanded = expandedProjects.has(`${client.client_id}-${project.project_id}`);
    return (
      <div key={project.project_id} className="grouped-project">
        <button
          className="grouped-project-header"
          onClick={() => toggleProject(client.client_id, project.project_id)}
        >
          <img
            src={`${BASE}/icons/svg-52.svg`}
            alt="Toggle"
            className={`grouped-chevron ${isExpanded ? 'expanded' : ''}`}
            style={{ width: '14px', height: '14px' }}
          />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">
            {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
          </span>
        </button>
        {isExpanded && (
          <div className="grouped-project-content">
            {renderProjectHeader()}
            {project.tasks.map((task) => renderTaskRow(task, client.client_id, project.project_id))}
          </div>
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
            alt="Toggle"
            className={`grouped-chevron ${isExpanded ? 'expanded' : ''}`}
            style={{ width: '16px', height: '16px' }}
          />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">
            {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
          </span>
        </button>
        {isExpanded && (
          <div className="grouped-client-content">
            {client.projects.map((project) => renderProject(project, client))}
          </div>
        )}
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
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" type="button">
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" type="button">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List View" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" type="button">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped View" />
          </button>
        </div>
      </div>

      <div className="worklist-table-container grouped-container">
        {error ? (
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button onClick={loadData}>Retry</button>
          </div>
        ) : loading ? (
          <div className="loading-skeleton">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <div className="grouped-list">
            {data.clients.map((client) => renderClient(client))}
          </div>
        )}
      </div>

      {!loading && !error && data && data.clients.length > 0 && (
        <div className="worklist-footer">
          <div className="footer-info">
            <span className="footer-text">
              {data.total_tasks} task{data.total_tasks !== 1 ? 's' : ''} across {data.total_clients} client{data.total_clients !== 1 ? 's' : ''}
            </span>
            <div className="page-size-selector">
              <span className="footer-text">Clients per page</span>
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
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}