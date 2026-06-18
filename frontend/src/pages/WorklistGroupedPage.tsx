import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, ClientGroupItem, ProjectGroupItem, WorklistTaskResponse } from '../types';

export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [pageSize, setPageSize] = useState(10);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: { search?: string } = {};
      if (search.trim()) params.search = search.trim();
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
  }, [search]);

  useEffect(() => {
    loadData();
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
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_worklist_task_status(task.id, { status: newStatus });
      if (data) {
        const updatedClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        })) as ClientGroupItem[];
        setData({ ...data, clients: updatedClients });
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const getTaskIndicatorClass = (taskType: string) => {
    if (taskType === 'Approval') return 'approval';
    if (taskType === 'Input Required') return 'input-required';
    return 'review';
  };

  const renderTaskRow = (task: WorklistTaskResponse) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">
        <span className="grouped-task-step-text">{task.step_name}</span>
      </div>
      <div className="grouped-task-type">
        <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
        <span className="task-label">{task.task_type}</span>
      </div>
      <div className="grouped-task-status">
        <button
          className={`status-btn ${task.status}`}
          onClick={() => handleStatusToggle(task)}
          disabled={updatingTaskId === task.id}
        >
          {task.status === 'completed' ? 'Completed' : (updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      </div>
    </div>
  );

  const renderProject = (project: ProjectGroupItem) => {
    const isExpanded = expandedProjects.has(project.project_id);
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

  const renderClient = (client: ClientGroupItem) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img src={`${BASE}/icons/svg-51.svg`} alt="" className="grouped-chevron" style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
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
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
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
        <button className="filter-btn" type="button">
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className="view-toggle-btn"
            onClick={() => navigate('/worklist')}
          >
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn active"
          >
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="grouped-wrapper">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="grouped-client">
              <div className="grouped-client-header">
                <div className="loading-skeleton" style={{ width: 200, height: 21 }} />
              </div>
            </div>
          ))}
        </div>
      ) : data && data.clients.length === 0 ? (
        <div className="grouped-wrapper">
          <div className="empty-state">No tasks found.</div>
        </div>
      ) : data && (
        <div className="grouped-wrapper">
          {data.clients.map(renderClient)}
        </div>
      )}
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">
            {data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients
          </span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Clients per page</span>
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}