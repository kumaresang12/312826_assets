import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_grouped, toggle_task_completion } from '../api-client';
import type { GroupedWorklistResponse, GroupedWorklistClient, GroupedWorklistProject, GroupedWorklistTask, GroupedWorklistListParams, TaskType, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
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
      const params: GroupedWorklistListParams = { clients_per_page: clientsPerPage };
      if (search) params.search = search;
      const res = await get_worklist_grouped(params);
      setData(res);
      const clientIds = new Set(res.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      res.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [clientsPerPage, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => { loadData(); }, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setSearch(value); }, 300);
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

  const handleToggleCompletion = async (task: GroupedWorklistTask) => {
    setUpdatingTask(task.id);
    const newCompleted = task.status === 'pending';
    try {
      await toggle_task_completion(task.id, { completed: newCompleted });
      if (data) {
        const updated: GroupedWorklistResponse = {
          ...data,
          clients: data.clients.map(c => ({
            ...c,
            projects: c.projects.map(p => ({
              ...p,
              tasks: p.tasks.map(t => t.id === task.id ? { ...t, status: (newCompleted ? 'completed' : 'pending') as TaskStatus } : t)
            }))
          }))
        };
        setData(updated);
      }
      setToast(newCompleted ? 'Task marked as completed' : 'Task reverted to pending');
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

  const renderTaskRow = (task: GroupedWorklistTask) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">{task.step_name}</div>
      <div className="grouped-task-type">
        <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
        <span className="task-label">{task.task_type}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status}`}
          onClick={() => handleToggleCompletion(task)}
          disabled={updatingTask === task.id}
        >
          {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      </div>
    </div>
  );

  const renderProject = (project: GroupedWorklistProject) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img src={`${BASE}/icons/svg-52.svg`} alt="" className={`grouped-chevron${isExpanded ? '' : ' collapsed'}`} style={{ width: 14, height: 14 }} />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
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

  const renderClient = (client: GroupedWorklistClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img src={`${BASE}/icons/svg-51.svg`} alt="" className={`grouped-chevron${isExpanded ? '' : ' collapsed'}`} style={{ width: 16, height: 16 }} />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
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
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            defaultValue={search}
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
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <span className="error-state-text">Unable to load tasks. Please try again.</span>
          <button className="retry-btn" onClick={loadData}>Retry</button>
        </div>
      ) : loading ? (
        <div className="grouped-wrapper">
          {[1, 2, 3].map(i => (
            <div key={i} className="grouped-client">
              <div className="grouped-client-header">
                <div className="loading-skeleton" style={{ width: 200, height: 21 }} />
              </div>
            </div>
          ))}
        </div>
      ) : data && data.clients.length === 0 ? (
        <div className="grouped-wrapper">
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        </div>
      ) : (
        <div className="grouped-wrapper">
          {data?.clients.map(renderClient)}
        </div>
      )}
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="pagination-select"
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}