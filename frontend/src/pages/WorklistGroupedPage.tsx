import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, GroupedClient, GroupedProject, Task, TaskStatus, GroupedTasksParams } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const loadData = useCallback(async (params: GroupedTasksParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped({
        search: params.search || undefined,
        page: params.page || 1,
        page_size: params.page_size || pageSize,
      });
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
  }, [pageSize]);
  useEffect(() => {
    loadData();
  }, [loadData]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      loadData({ search });
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingId(null);
    }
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
  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    if (mode === 'flat') {
      navigate('/worklist');
    }
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    loadData({ page_size: newSize, page: 1 });
  };
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const renderTaskRow = (task: Task) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-cell step">
        <span className="step-name">{task.step_name}</span>
      </div>
      <div className="grouped-task-cell task">
        <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
        <span className="task-type">{task.task_type}</span>
      </div>
      <div className="grouped-task-cell status">
        <button
          className={`status-btn ${task.status}`}
          onClick={() => handleStatusToggle(task)}
          disabled={updatingId === task.id}
        >
          {task.status === 'completed' ? 'Completed' : (updatingId === task.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      </div>
    </div>
  );
  const renderProject = (project: GroupedProject) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <div className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
          <img
            src={`${import.meta.env.BASE_URL}icons/svg-52.svg`}
            alt="chevron"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
        </div>
        {isExpanded && (
          <div className="grouped-project-content">
            <div className="grouped-table-header">
              <div className="grouped-header-cell step"><span className="grouped-header-text">STEP</span></div>
              <div className="grouped-header-cell task"><span className="grouped-header-text">TASK</span></div>
              <div className="grouped-header-cell status"><span className="grouped-header-text">STATUS</span></div>
            </div>
            {project.tasks.map(renderTaskRow)}
          </div>
        )}
      </div>
    );
  };
  const renderClient = (client: GroupedClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <div className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
          <img
            src={`${import.meta.env.BASE_URL}icons/svg-51.svg`}
            alt="chevron"
            className="grouped-chevron"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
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
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${import.meta.env.BASE_URL}icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={() => {}}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 4h14M4 9h10M6 14h6" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => handleViewToggle('flat')}>
            <img src={`${import.meta.env.BASE_URL}icons/svg-49.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" onClick={() => handleViewToggle('grouped')}>
            <img src={`${import.meta.env.BASE_URL}icons/svg-50.svg`} alt="grid" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadData()}>Retry</button>
        </div>
      ) : loading ? (
        <div className="grouped-container">
          {[1, 2, 3].map(i => (
            <div key={i} className="grouped-client">
              <div className="grouped-client-header">
                <div className="loading-skeleton" style={{ width: 16, height: 16 }} />
                <div className="loading-skeleton" style={{ width: 120, height: 21 }} />
                <div className="loading-skeleton" style={{ width: 100, height: 18 }} />
              </div>
            </div>
          ))}
        </div>
      ) : !data || data.clients.length === 0 ? (
        <div className="grouped-container">
          <div className="empty-state">No tasks found</div>
        </div>
      ) : (
        <div className="grouped-container">
          {data.clients.map(renderClient)}
        </div>
      )}
      <div className="grouped-pagination">
        <div className="grouped-pagination-info">
          <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
          <div className="pagination-select-wrapper">
            <span className="pagination-text">Clients per page</span>
            <div style={{ position: 'relative' }}>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${import.meta.env.BASE_URL}icons/image.svg`} alt="dropdown" style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, pointerEvents: 'none' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}