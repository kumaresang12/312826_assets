import { useState, useEffect, useCallback } from 'react';
import { get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, GroupedClient, GroupedProject, Task, TaskType, TaskStatus } from '../types';
export default function WorklistGroupedPage() {
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadGroupedTasks = useCallback(async (params: { search?: string; page?: number; page_size?: number } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped({
        search: params.search || undefined,
        page: params.page || 1,
        page_size: params.page_size || pageSize,
      });
      setGroupedData(res);
      if (res.clients.length > 0) {
        const allClientIds = new Set(res.clients.map(c => c.client_id));
        setExpandedClients(allClientIds);
        const allProjectIds = new Set<string>();
        res.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
        setExpandedProjects(allProjectIds);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize]);
  useEffect(() => {
    loadGroupedTasks();
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadGroupedTasks({ search: value, page: 1, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    loadGroupedTasks({ search, page: 1, page_size: newSize });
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
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      if (groupedData) {
        const updated = { ...groupedData };
        updated.clients = updated.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setGroupedData(updated);
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypeClass = (type: TaskType): string => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadGroupedTasks()}>Retry</button>
        </div>
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-48.svg" alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" title="Filter">
          <img src="/icons/svg-1.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" title="List view">
            <img src="/icons/svg-49.svg" alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" title="Grouped view">
            <img src="/icons/svg-50.svg" alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="grouped-table-wrapper">
        {loading ? (
          <div style={{ padding: 20 }}>
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 1 }} />
            ))}
          </div>
        ) : !groupedData || groupedData.clients.length === 0 ? (
          <div className="empty-state">No tasks pending</div>
        ) : (
          groupedData.clients.map((client: GroupedClient) => (
            <div key={client.client_id} className="grouped-client">
              <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
                <img src="/icons/svg-51.svg" alt="Expand" style={{ width: 16, height: 16 }} />
                <span className="grouped-client-name">{client.client_name}</span>
                <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.client_id) && client.projects.map((project: GroupedProject) => (
                <div key={project.project_id} className="grouped-project">
                  <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
                    <img src="/icons/svg-52.svg" alt="Expand" style={{ width: 14, height: 14 }} />
                    <span className="grouped-project-name">{project.project_name}</span>
                    <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                  </button>
                  {expandedProjects.has(project.project_id) && (
                    <>
                      <div className="grouped-task-header">
                        <span className="grouped-col-step">STEP</span>
                        <span className="grouped-col-task">TASK</span>
                        <span className="grouped-col-status">STATUS</span>
                        <span className="grouped-col-action"></span>
                      </div>
                      {project.tasks.map((task: Task) => (
                        <div key={task.id} className="grouped-task-row">
                          <span className="grouped-col-step grouped-task-step">{task.step_name}</span>
                          <div className="grouped-col-task">
                            <div className="task-type-pill">
                              <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                              <span className="task-type-label">{task.task_type}</span>
                            </div>
                          </div>
                          <div className="grouped-col-status">
                            <button
                              className={`status-btn ${task.status}`}
                              onClick={() => handleStatusToggle(task)}
                              disabled={updatingTask === task.id}
                            >
                              {task.status === 'completed' ? (
                                <span>Completed</span>
                              ) : (
                                <span>{updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                              )}
                            </button>
                          </div>
                          <div className="grouped-col-action">
                            <button className="action-btn-grouped" title="Go to task">
                              <img src="/icons/svg-20.svg" alt="Arrow" style={{ width: 16, height: 16 }} />
                            </button>
                          </div>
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
      <div className="grouped-pagination-wrapper">
        <div className="grouped-pagination-info">
          <span className="pagination-text">
            {groupedData ? `${groupedData.total_tasks} tasks across ${groupedData.total_clients} clients` : ''}
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <select
              className="pagination-select"
              value={pageSize}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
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