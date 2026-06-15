import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks_grouped, complete_task } from '../api-client';
import type { TaskGroupedResponse, TaskListParams, ClientTaskGroup, ProjectTaskGroup, TaskInGroup } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<TaskGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped(params);
      setData(response);
      const clientIds = new Set(response.clients.map(c => c.id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({ search, page, page_size: pageSize });
  }, [loadData, page, pageSize]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadData({ search: value, page: 1, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setPageSize(newSize);
    setPage(1);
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

  const handleComplete = async (taskId: string) => {
    setPendingAction(taskId);
    try {
      await complete_task(taskId);
      setToast('Task marked as completed');
      loadData({ search, page, page_size: pageSize });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPendingAction(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'REVIEW': return 'review';
      case 'APPROVAL': return 'approval';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'COMPLETED': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REVIEW': return 'Review';
      case 'APPROVAL': return 'Approval';
      case 'INPUT_REQUIRED': return 'Input Required';
      case 'COMPLETED': return 'Completed';
      default: return status;
    }
  };

  const getTaskTypeLabel = (taskType: string) => {
    switch (taskType) {
      case 'REVIEW': return 'Review';
      case 'APPROVAL': return 'Approval';
      case 'INPUT_REQUIRED': return 'Input Required';
      default: return taskType;
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider"></div>
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped" />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="loading-container">Loading tasks...</div>
      ) : error ? (
        <div className="error-container">{error}</div>
      ) : !data || data.clients.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-text">No tasks found.</p>
        </div>
      ) : (
        <>
          <div className="grouped-table-container">
            {data.clients.map((client: ClientTaskGroup) => (
              <div key={client.id} className="client-group">
                <button className="client-header" onClick={() => toggleClient(client.id)}>
                  <img
                    src={`${BASE}/icons/svg-51.svg`}
                    alt=""
                    className="chevron-icon"
                    style={{ transform: expandedClients.has(client.id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                  />
                  <span className="client-name">{client.name}</span>
                  <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </button>
                {expandedClients.has(client.id) && client.projects.map((project: ProjectTaskGroup) => (
                  <div key={project.id} className="project-group">
                    <button className="project-header" onClick={() => toggleProject(project.id)}>
                      <img
                        src={`${BASE}/icons/svg-52.svg`}
                        alt=""
                        className="chevron-icon-small"
                        style={{ transform: expandedProjects.has(project.id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                      />
                      <span className="project-name">{project.name}</span>
                      <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </button>
                    {expandedProjects.has(project.id) && (
                      <>
                        <div className="task-table-header">
                          <div className="task-col-step">STEP</div>
                          <div className="task-col-task">TASK</div>
                          <div className="task-col-status">STATUS</div>
                          <div className="task-col-action"></div>
                        </div>
                        {project.tasks.map((task: TaskInGroup) => (
                          <div key={task.id} className="task-row">
                            <div className="task-col-step">
                              <span className="task-step-name">{task.step_name}</span>
                            </div>
                            <div className="task-col-task">
                              <span className={`status-dot ${getStatusClass(task.status)}`}></span>
                              <span className="task-type-label">{getTaskTypeLabel(task.task_type)}</span>
                            </div>
                            <div className="task-col-status">
                              {task.status === 'COMPLETED' ? (
                                <span className="completed-badge-grouped">
                                  <span>Completed</span>
                                </span>
                              ) : (
                                <button
                                  className="mark-completed-btn"
                                  onClick={() => handleComplete(task.id)}
                                  disabled={pendingAction === task.id}
                                >
                                  {pendingAction === task.id ? 'Saving...' : 'Mark as Completed'}
                                </button>
                              )}
                            </div>
                            <div className="task-col-action"></div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="pagination-container-grouped">
            <div className="pagination-info-grouped">
              <span className="pagination-text">{data.total_tasks} tasks across {data.clients.length} clients</span>
              <div className="page-size-selector">
                <span className="pagination-text">Clients per page</span>
                <select
                  className="page-size-select"
                  value={pageSize}
                  onChange={handlePageSizeChange}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        </>
      )}
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}