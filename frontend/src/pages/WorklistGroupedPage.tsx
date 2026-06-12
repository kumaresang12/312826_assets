import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTaskListParams, ClientGroup, GroupedTask, TaskType, TaskStatus } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [params, setParams] = useState<GroupedTaskListParams>({
    page: 1,
    page_size: 10
  });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const loadData = useCallback(async (p: GroupedTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped(p);
      setClients(res.clients);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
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
  }, []);
  useEffect(() => {
    loadData(params);
  }, [params, loadData]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setParams(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleStatusToggle = async (task: GroupedTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setClients(prev => prev.map(client => ({
        ...client,
        projects: client.projects.map(project => ({
          ...project,
          tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        }))
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingTask(null);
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
  const handlePageSizeChange = (size: number) => {
    setParams(prev => ({ ...prev, page_size: size, page: 1 }));
  };
  const getTaskTypeClass = (type: TaskType): string => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={() => console.log('Open filter panel')}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="grid" />
          </button>
        </div>
      </div>
      <div className="grouped-table-wrapper">
        {error ? (
          <div className="empty-state">
            <span className="empty-state-text">Unable to load tasks. Please try again.</span>
            <button className="retry-btn" onClick={() => loadData(params)}>Retry</button>
          </div>
        ) : loading ? (
          <div className="loading-skeleton">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="skeleton-row">
                <div className="skeleton-cell" style={{ width: '100%' }} />
              </div>
            ))}
          </div>
        ) : clients.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</span>
          </div>
        ) : (
          <div className="grouped-content">
            {clients.map(client => (
              <div key={client.client_id} className="client-accordion">
                <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                  <img src={`${BASE}/icons/svg-51.svg`} alt="expand" className="accordion-icon" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                  <span className="client-name">{client.client_name}</span>
                  <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </div>
                {expandedClients.has(client.client_id) && (
                  <div className="client-projects">
                    {client.projects.map(project => (
                      <div key={project.project_id} className="project-accordion">
                        <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                          <img src={`${BASE}/icons/svg-52.svg`} alt="expand" className="accordion-icon-sm" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                          <span className="project-name">{project.project_name}</span>
                          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                        </div>
                        {expandedProjects.has(project.project_id) && (
                          <div className="project-tasks">
                            <div className="tasks-column-header">
                              <div className="col-step">STEP</div>
                              <div className="col-task">TASK</div>
                              <div className="col-status">STATUS</div>
                            </div>
                            {project.tasks.map(task => (
                              <div key={task.id} className="task-row">
                                <div className="col-step">
                                  <span className="task-step-name">{task.step_name}</span>
                                </div>
                                <div className="col-task">
                                  <div className="task-type-indicator">
                                    <span className={`task-dot ${getTaskTypeClass(task.task_type)}`} />
                                    <span className="task-type-label">{task.task_type}</span>
                                  </div>
                                </div>
                                <div className="col-status">
                                  <button
                                    className={`status-btn ${task.status}`}
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingTask === task.id}
                                  >
                                    {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="grouped-pagination">
        <div className="grouped-pagination-info">
          <span className="pagination-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="pagination-select"
              value={params.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}