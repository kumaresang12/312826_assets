import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GroupedClient, GroupedProject, Task } from '../types';
import { get_tasks_grouped, update_task_status } from '../api-client';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updating, setUpdating] = useState<string | null>(null);
  const loadData = useCallback(async (params: { search?: string; page?: number; page_size?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped(params);
      setData(res.clients);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
      setPagination(res.pagination);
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
    loadData({ page: 1, page_size: pageSize });
  }, [loadData, pageSize]);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      loadData({ search: value, page: 1, page_size: pageSize });
    }, 300);
    setDebounce(t);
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
  const handleStatusToggle = async (task: Task) => {
    setUpdating(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_task_status(task.id, { status: newStatus });
      loadData({ search, page: pagination.page, page_size: pageSize });
    } catch (e) {
      console.error('Failed to update task', e);
    } finally {
      setUpdating(null);
    }
  };
  const getTaskTypeColor = (type: string) => {
    if (type === 'Review') return 'var(--color-review)';
    if (type === 'Approval') return 'var(--color-approval)';
    return 'var(--color-input-required)';
  };
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
  };
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-row">
        <div className="search-input-wrap">
          <img src={`${import.meta.env.BASE_URL}/icons/svg-48.svg`} alt="search" className="search-input-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src={`${import.meta.env.BASE_URL}/icons/svg-49.svg`} alt="filter" style={{width:'18px',height:'18px'}} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-49.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-50.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadData({ search, page: pagination.page, page_size: pageSize })}>Retry</button>
        </div>
      ) : (
        <div className="grouped-table">
          {loading ? (
            <div style={{padding: '16px'}}>
              {[1,2,3,4,5].map(i => (
                <div key={i} className="loading-skeleton" style={{height: '53px', marginBottom: '1px'}} />
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="empty-state">No tasks found.</div>
          ) : (
            data.map(client => (
              <div key={client.client_id} className="grouped-client">
                <div className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
                  <img src={`${import.meta.env.BASE_URL}/icons/svg-51.svg`} alt="expand" className="grouped-expand-icon" style={{transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
                  <span className="grouped-client-name">{client.client_name}</span>
                  <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </div>
                {expandedClients.has(client.client_id) && client.projects.map(project => (
                  <div key={project.project_id} className="grouped-project">
                    <div className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
                      <img src={`${import.meta.env.BASE_URL}/icons/svg-52.svg`} alt="expand" className="grouped-expand-icon-sm" style={{transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
                      <span className="grouped-project-name">{project.project_name}</span>
                      <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <>
                        <div className="grouped-task-header">
                          <span className="grouped-task-col-step">STEP</span>
                          <span className="grouped-task-col-task">TASK</span>
                          <span className="grouped-task-col-status">STATUS</span>
                        </div>
                        {project.tasks.map(task => (
                          <div key={task.id} className="grouped-task-row">
                            <span className="grouped-task-cell-step">{task.step_name}</span>
                            <span className="grouped-task-cell-task">
                              <span className="task-type-dot" style={{background: getTaskTypeColor(task.task_type)}} />
                              <span>{task.task_type}</span>
                            </span>
                            <span className="grouped-task-cell-status">
                              {task.status === 'completed' ? (
                                <button className="status-btn completed" onClick={() => handleStatusToggle(task)} disabled={updating === task.id}>
                                  Completed
                                </button>
                              ) : (
                                <button className="status-btn pending" onClick={() => handleStatusToggle(task)} disabled={updating === task.id}>
                                  Mark as Completed
                                </button>
                              )}
                            </span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}
      <div className="pagination-row-grouped">
        <div className="pagination-info-grouped">
          <span className="pagination-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select className="pagination-select" value={pageSize} onChange={e => handlePageSizeChange(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}