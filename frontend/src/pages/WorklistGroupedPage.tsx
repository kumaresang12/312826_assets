import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_grouped, update_worklist_task_status } from '../api-client';
import type { WorklistGroupedResponse, WorklistGroupedClient, WorklistGroupedProject, WorklistTask, WorklistGroupedParams, TaskStatus } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set(response.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({ clients_per_page: clientsPerPage });
  }, [clientsPerPage, loadData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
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
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="page-content">
          <div className="error-state">
            <span className="error-text">{error}</span>
            <button className="retry-btn" onClick={() => loadData({ search, clients_per_page: clientsPerPage })}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="page-toolbar">
          <div className="search-input">
            <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-input-icon" />
            <input
              type="text"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn">
            <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn">
              <img src={`${BASE}/icons/svg-49.svg`} alt="list view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/svg-50.svg`} alt="grouped view" />
            </button>
          </div>
        </div>
        <div className="grouped-table-container">
          {loading ? (
            <div className="grouped-loading">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="grouped-client-skeleton">
                  <div className="loading-skeleton" style={{ height: 42, width: '100%' }} />
                </div>
              ))}
            </div>
          ) : !data || data.clients.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-text">No tasks found.</span>
            </div>
          ) : (
            data.clients.map((client) => (
              <div key={client.client_id} className="grouped-client">
                <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
                  <img
                    src={`${BASE}/icons/svg-51.svg`}
                    alt="expand"
                    className="grouped-expand-icon"
                    style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                  />
                  <span className="grouped-client-name">{client.client_name}</span>
                  <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </button>
                {expandedClients.has(client.client_id) && (
                  <div className="grouped-client-content">
                    {client.projects.map((project) => (
                      <div key={project.project_id} className="grouped-project">
                        <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
                          <img
                            src={`${BASE}/icons/svg-52.svg`}
                            alt="expand"
                            className="grouped-project-expand-icon"
                            style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                          />
                          <span className="grouped-project-name">{project.project_name}</span>
                          <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                        </button>
                        {expandedProjects.has(project.project_id) && (
                          <div className="grouped-project-content">
                            <div className="grouped-tasks-header">
                              <span className="grouped-tasks-header-step">STEP</span>
                              <span className="grouped-tasks-header-task">TASK</span>
                              <span className="grouped-tasks-header-status">STATUS</span>
                            </div>
                            {project.tasks.map((task) => (
                              <div key={task.id} className="grouped-task-row">
                                <span className="grouped-task-step">{task.step_name}</span>
                                <div className="grouped-task-type">
                                  <span className={`task-indicator ${task.task_type}`} />
                                  <span className="task-label">{formatTaskType(task.task_type)}</span>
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
            <span className="pagination-text">{data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients</span>
            <div className="pagination-per-page">
              <span className="pagination-text">Clients per page</span>
              <select
                className="pagination-select"
                value={clientsPerPage}
                onChange={(e) => setClientsPerPage(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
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