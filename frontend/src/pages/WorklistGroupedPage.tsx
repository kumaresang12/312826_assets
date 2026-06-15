import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, ClientGroup, ProjectGroup, GroupedTask, TaskStatus } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped({ search: search || undefined, clients_per_page: clientsPerPage, page });
      setData(res);
      const clientIds = new Set(res.clients.map(c => c.client_id));
      const projectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(clientIds);
      setExpandedProjects(projectIds);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [search, clientsPerPage, page]);
  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    const interval = setInterval(() => { loadData(); }, 60000);
    return () => clearInterval(interval);
  }, [loadData]);
  const handleSearch = (val: string) => {
    setSearch(val);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setPage(1); }, 300);
    setDebounce(t);
  };
  const handleStatusToggle = async (task: GroupedTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingId(task.task_id);
    try {
      await update_task_status(task.task_id, { status: newStatus });
      loadData();
    } catch (e) { console.error(e); }
    finally { setUpdatingId(null); }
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
  const getTaskTypeDotClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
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
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <button className="filter-btn" onClick={() => {}}><img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} /></button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')}><img src={`${BASE}/icons/svg-49.svg`} alt="list" /></button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active"><img src={`${BASE}/icons/svg-50.svg`} alt="grouped" /></button>
        </div>
      </div>
      {error && <div style={{ padding: 16, color: 'var(--color-error)' }}>{error} <button onClick={() => loadData()}>Retry</button></div>}
      {loading && !data && <div style={{ padding: 16 }}>Loading...</div>}
      {!loading && data && data.clients.length === 0 && !error && <div style={{ padding: 16, color: 'var(--color-primary)' }}>No tasks found</div>}
      {data && data.clients.length > 0 && (
        <div className="grouped-table">
          {data.clients.map((client: ClientGroup) => (
            <div key={client.client_id} className="client-accordion">
              <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                <img src={`${BASE}/icons/svg-51.svg`} alt="expand" className="client-header-icon" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                <span className="client-header-name">{client.client_name}</span>
                <span className="client-header-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
              </div>
              {expandedClients.has(client.client_id) && client.projects.map((project: ProjectGroup) => (
                <div key={project.project_id} className="project-accordion">
                  <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                    <img src={`${BASE}/icons/svg-52.svg`} alt="expand" className="project-header-icon" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                    <span className="project-header-name">{project.project_name}</span>
                    <span className="project-header-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                  </div>
                  {expandedProjects.has(project.project_id) && (
                    <>
                      <div className="grouped-task-header">
                        <span className="grouped-task-header-cell grouped-task-header-step">STEP</span>
                        <span className="grouped-task-header-cell grouped-task-header-task">TASK</span>
                        <span className="grouped-task-header-cell grouped-task-header-status">STATUS</span>
                      </div>
                      {project.tasks.map((task: GroupedTask) => (
                        <div key={task.task_id} className="grouped-task-row">
                          <span className="grouped-task-cell grouped-task-step">{task.step_name}</span>
                          <div className="grouped-task-cell grouped-task-type">
                            <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                            <span>{task.task_type}</span>
                          </div>
                          <div className="grouped-task-cell grouped-task-status">
                            <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingId === task.task_id}>
                              {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {data && (
        <div className="grouped-pagination">
          <span className="grouped-pagination-text">{data.total_tasks} tasks across {data.total_clients} clients</span>
          <div className="grouped-pagination-select">
            <span className="grouped-pagination-text">Clients per page</span>
            <select className="grouped-select" value={clientsPerPage} onChange={e => { setClientsPerPage(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}