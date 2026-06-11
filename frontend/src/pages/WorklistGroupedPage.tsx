import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTaskClient, GroupedTaskListResponse, GroupedTaskListParams, Task } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTaskClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: GroupedTaskListParams = { page, page_size: pageSize };
      if (search.trim()) params.search = search.trim();
      const res: GroupedTaskListResponse = await get_tasks_grouped(params);
      setData(res.items);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
      const clientIds = new Set(res.items.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      res.items.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);
  useEffect(() => { loadData(); }, [loadData]);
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
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setData(prev => prev.map(client => ({
        ...client,
        projects: client.projects.map(project => ({
          ...project,
          tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        }))
      })));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskDotColor = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'var(--color-teal)';
      case 'Approval': return 'var(--color-purple)';
      case 'Input Required': return 'var(--color-red)';
      default: return 'var(--color-secondary)';
    }
  };
  return (
    <div className="worklist-grouped-page">
      <div className="worklist-grouped-header">
        <h1 className="worklist-grouped-title">My Worklist</h1>
        <p className="worklist-grouped-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-grouped-toolbar">
        <div className="worklist-grouped-search">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="worklist-grouped-search-icon" />
          <input
            type="text"
            className="worklist-grouped-search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <button className="worklist-grouped-filter-btn">
          <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="worklist-grouped-view-toggle">
          <button className="worklist-grouped-view-btn" onClick={() => navigate('/worklist')}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="worklist-grouped-view-divider" />
          <button className="worklist-grouped-view-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="worklist-grouped-content">
        {loading ? (
          <div className="worklist-grouped-loading">Loading...</div>
        ) : error ? (
          <div className="worklist-grouped-error">{error}</div>
        ) : data.length === 0 ? (
          <div className="worklist-grouped-empty">No tasks found.</div>
        ) : (
          <div className="worklist-grouped-accordion">
            {data.map(client => (
              <div key={client.client_id} className="client-accordion">
                <button className="client-accordion-header" onClick={() => toggleClient(client.client_id)}>
                  <img src={`${BASE}/icons/svg-51.svg`} alt="Toggle" className="client-accordion-chevron" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                  <span className="client-accordion-name">{client.client_name}</span>
                  <span className="client-accordion-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </button>
                {expandedClients.has(client.client_id) && (
                  <div className="client-accordion-content">
                    {client.projects.map(project => (
                      <div key={project.project_id} className="project-accordion">
                        <button className="project-accordion-header" onClick={() => toggleProject(project.project_id)}>
                          <img src={`${BASE}/icons/svg-52.svg`} alt="Toggle" className="project-accordion-chevron" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                          <span className="project-accordion-name">{project.project_name}</span>
                          <span className="project-accordion-meta">{project.step_count} steps · {project.task_count} tasks</span>
                        </button>
                        {expandedProjects.has(project.project_id) && (
                          <div className="project-accordion-content">
                            <div className="task-table-header">
                              <div className="task-table-col step-col">STEP</div>
                              <div className="task-table-col task-col">TASK</div>
                              <div className="task-table-col status-col">STATUS</div>
                              <div className="task-table-col action-col"></div>
                            </div>
                            {project.tasks.map(task => (
                              <div key={task.id} className="task-row">
                                <div className="task-table-col step-col">
                                  <span className="task-step-name">{task.step_name}</span>
                                </div>
                                <div className="task-table-col task-col">
                                  <span className="task-type-dot" style={{ background: getTaskDotColor(task.task_type) }} />
                                  <span className="task-type-label">{task.task_type}</span>
                                </div>
                                <div className="task-table-col status-col">
                                  <button
                                    className={`task-status-btn ${task.status}`}
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingTask === task.id}
                                  >
                                    {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                                  </button>
                                </div>
                                <div className="task-table-col action-col"></div>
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
      <div className="worklist-grouped-footer">
        <div className="worklist-grouped-footer-left">
          <span className="worklist-grouped-footer-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="worklist-grouped-page-size-wrapper">
            <span className="worklist-grouped-footer-text">Clients per page</span>
            <div className="worklist-grouped-page-size" onClick={() => setPageSize(pageSize === 10 ? 20 : 10)}>
              <span>{pageSize}</span>
              <img src={`${BASE}/icons/image.svg`} alt="Dropdown" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}