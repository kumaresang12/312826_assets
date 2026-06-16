import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { GroupedWorklistResponse, ClientTaskGroup, ProjectTaskGroup, WorklistTask, TaskStatus, GroupedWorklistParams } from '../types';

export default function WorklistGroupedViewPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const loadData = async (params: GroupedWorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      const clientsMap: Record<string, boolean> = {};
      const projectsMap: Record<string, boolean> = {};
      response.clients.forEach(client => {
        clientsMap[client.client_id] = true;
        client.projects.forEach(project => {
          projectsMap[project.project_id] = true;
        });
      });
      setExpandedClients(clientsMap);
      setExpandedProjects(projectsMap);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData({ search: search || undefined, clients_per_page: clientsPerPage });
  }, [search, clientsPerPage]);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    setUpdatingTaskId(task.id);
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
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'review': return 'var(--worklist-review)';
      case 'approval': return 'var(--worklist-approval)';
      case 'input_required': return 'var(--worklist-input-required)';
      default: return 'var(--worklist-review)';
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
      <div className="grouped-task-step">{task.step_name}</div>
      <div className="grouped-task-type">
        <span className="grouped-task-dot" style={{ backgroundColor: getTaskTypeColor(task.task_type) }} />
        <span>{getTaskTypeLabel(task.task_type)}</span>
      </div>
      <div className="grouped-task-status">
        {task.status === 'completed' ? (
          <button
            className="grouped-status-completed"
            onClick={() => handleStatusToggle(task)}
            disabled={updatingTaskId === task.id}
          >
            Completed
          </button>
        ) : (
          <button
            className="grouped-status-pending"
            onClick={() => handleStatusToggle(task)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
    </div>
  );

  const renderProject = (project: ProjectTaskGroup) => {
    const isExpanded = expandedProjects[project.project_id];
    return (
      <div key={project.project_id} className="grouped-project">
        <div className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${BASE}/icons/button-36.svg`}
            alt="toggle"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </div>
        {isExpanded && (
          <div className="grouped-project-content">
            <div className="grouped-table-header">
              <div className="grouped-th-step">STEP</div>
              <div className="grouped-th-task">TASK</div>
              <div className="grouped-th-status">STATUS</div>
            </div>
            {project.tasks.map(renderTaskRow)}
          </div>
        )}
      </div>
    );
  };

  const renderClient = (client: ClientTaskGroup) => {
    const isExpanded = expandedClients[client.client_id];
    return (
      <div key={client.client_id} className="grouped-client">
        <div className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${BASE}/icons/button-35.svg`}
            alt="toggle"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </div>
        {isExpanded && (
          <div className="grouped-client-content">
            {client.projects.map(renderProject)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="worklist-page">
      <div className="worklist-container">
        <div className="worklist-header">
          <h1 className="worklist-title">My Worklist</h1>
          <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-toolbar">
          <div className="worklist-search-container">
            <div className="worklist-search-input">
              <img src={`${BASE}/icons/container-8.svg`} alt="search" className="worklist-search-icon" />
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="worklist-search-field"
              />
            </div>
          </div>
          <button className="worklist-filter-btn">
            <img src={`${BASE}/icons/button-31.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="worklist-view-toggle">
            <button className="worklist-view-btn" onClick={() => navigate('/worklist')}>
              <img src={`${BASE}/icons/button-33.svg`} alt="list" style={{ width: 16, height: 16 }} />
            </button>
            <div className="worklist-view-divider" />
            <button className="worklist-view-btn worklist-view-btn-active">
              <img src={`${BASE}/icons/button-34.svg`} alt="grouped" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="grouped-container">
          {loading ? (
            <div className="worklist-loading">Loading tasks...</div>
          ) : error ? (
            <div className="worklist-error">{error}</div>
          ) : !data || data.clients.length === 0 ? (
            <div className="worklist-empty">No tasks found.</div>
          ) : (
            data.clients.map(renderClient)
          )}
        </div>
        <div className="grouped-pagination">
          <div className="grouped-pagination-info">
            <span className="grouped-pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
            <div className="grouped-page-size">
              <span className="grouped-pagination-text">Clients per page</span>
              <div className="grouped-page-size-select">
                <select
                  value={clientsPerPage}
                  onChange={(e) => setClientsPerPage(Number(e.target.value))}
                  className="grouped-page-size-dropdown"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <img src={`${BASE}/icons/image-fill.svg`} alt="dropdown" className="grouped-dropdown-icon" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="worklist-footer">
        <span>© 2026 Accenture. All rights reserved.</span>
      </div>
      <button className="worklist-fab">
        <img src={`${BASE}/icons/reinvention-ai-8.svg`} alt="AI Chat" style={{ width: 28, height: 28 }} />
      </button>
    </div>
  );
}