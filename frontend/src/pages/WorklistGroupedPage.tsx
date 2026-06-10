import { useState, useEffect, useCallback } from 'react';
import { get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, ClientTaskGroup, ProjectTaskGroup, Task, GroupedTasksParams } from '../types';
export default function WorklistGroupedPage() {
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadGroupedTasks = useCallback(async (params: GroupedTasksParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped({
        search: params.search || undefined,
        page: params.page || 1,
        page_size: params.page_size || pageSize,
      });
      setGroupedData(response);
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
    loadGroupedTasks({ search });
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadGroupedTasks({ search: value, page: 1 });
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
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
      await update_task_status(task.id, { status: newStatus });
      loadGroupedTasks({ search });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    loadGroupedTasks({ search, page_size: newSize });
  };
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  if (error && !loading) {
    return (
      <div className="worklist-page">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadGroupedTasks({ search })}>Retry</button>
        </div>
      </div>
    );
  }
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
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
          <div className="filter-icon-placeholder" />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${import.meta.env.BASE_URL}icons/svg-49.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${import.meta.env.BASE_URL}icons/svg-50.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div className="grouped-table-wrapper">
        {loading ? (
          <div className="grouped-loading">
            {[1,2,3].map(i => (
              <div key={i} className="client-accordion">
                <div className="client-header">
                  <div className="loading-skeleton" style={{height:'21px',width:'120px'}} />
                </div>
              </div>
            ))}
          </div>
        ) : !groupedData || groupedData.clients.length === 0 ? (
          <div className="empty-state">No tasks pending</div>
        ) : (
          groupedData.clients.map((client: ClientTaskGroup) => (
            <div key={client.client_id} className="client-accordion">
              <button className="client-header" onClick={() => toggleClient(client.client_id)}>
                <img
                  src={`${import.meta.env.BASE_URL}icons/svg-51.svg`}
                  alt="expand"
                  className="accordion-chevron"
                  style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.client_id) && (
                <div className="client-content">
                  {client.projects.map((project: ProjectTaskGroup) => (
                    <div key={project.project_id} className="project-accordion">
                      <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                        <img
                          src={`${import.meta.env.BASE_URL}icons/svg-52.svg`}
                          alt="expand"
                          className="accordion-chevron-sm"
                          style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                        />
                        <span className="project-name">{project.project_name}</span>
                        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                      </button>
                      {expandedProjects.has(project.project_id) && (
                        <div className="project-content">
                          <div className="task-grid-header">
                            <div className="task-grid-col step-col">STEP</div>
                            <div className="task-grid-col task-col">TASK</div>
                            <div className="task-grid-col status-col">STATUS</div>
                            <div className="task-grid-col action-col"></div>
                          </div>
                          {project.tasks.map((task: Task) => (
                            <div key={task.id} className="task-grid-row">
                              <div className="task-grid-col step-col">
                                <span className="step-name">{task.step_name}</span>
                              </div>
                              <div className="task-grid-col task-col">
                                <span className={`task-dot ${getTaskTypeClass(task.task_type)}`} />
                                <span className="task-type-label">{task.task_type}</span>
                              </div>
                              <div className="task-grid-col status-col">
                                <button
                                  className={`status-btn ${task.status === 'Completed' ? 'completed' : 'pending'}`}
                                  onClick={() => handleStatusToggle(task)}
                                  disabled={updatingTask === task.id}
                                >
                                  {task.status === 'Completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                                </button>
                              </div>
                              <div className="task-grid-col action-col">
                                <button className="task-action-btn-grouped">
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
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <div className="grouped-pagination-info">
          <span className="pagination-text">{groupedData?.total_tasks || 0} tasks across {groupedData?.total_clients || 0} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <div className="page-size-select">
              <span className="page-size-value">{pageSize}</span>
              <img src={`${import.meta.env.BASE_URL}icons/image.svg`} alt="dropdown" className="page-size-icon" />
              <select
                className="page-size-hidden-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}