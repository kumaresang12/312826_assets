import React, { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks_grouped, update_worklist_task_status, BASE } from '../api-client';
import type { WorklistGroupedResponse, ClientTaskGroup, WorklistTask, WorklistGroupedParams } from '../types';

export default function WorklistGroupedPage() {
  const [data, setData] = useState<WorklistGroupedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchData = useCallback(async (params: WorklistGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      if (response.clients.length > 0) {
        const clientIds = new Set(response.clients.map(c => c.client_id));
        setExpandedClients(clientIds);
        const projectIds = new Set<string>();
        response.clients.forEach(c => {
          c.projects.forEach(p => projectIds.add(p.project_id));
        });
        setExpandedProjects(projectIds);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData({ search: search || undefined, clients_per_page: clientsPerPage, page });
  }, [clientsPerPage, page, fetchData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      fetchData({ search: search || undefined, clients_per_page: clientsPerPage, page: 1 });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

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

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_worklist_task_status(task.id, { status: newStatus });
      fetchData({ search: search || undefined, clients_per_page: clientsPerPage, page });
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task reverted to pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskDotClass = (taskType: string) => {
    if (taskType === 'Review') return 'review';
    if (taskType === 'Approval') return 'approval';
    return 'input-required';
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          Unable to load tasks. {error}
          <button onClick={() => fetchData({ page: 1, clients_per_page: 10 })}>Retry</button>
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
      <div className="search-filter-bar">
        <div className="search-input-wrap">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-49.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="grouped-table-wrap">
        {loading ? (
          <div className="grouped-loading">
            {[1, 2, 3].map(i => (
              <div key={i} className="grouped-client-skeleton">
                <div className="loading-skeleton" style={{ height: 42, width: '100%', marginBottom: 8 }} />
                <div className="loading-skeleton" style={{ height: 120, width: '100%' }} />
              </div>
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          data.clients.map((client: ClientTaskGroup) => (
            <div key={client.client_id} className="grouped-client">
              <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
                <img
                  src={`${BASE}/icons/svg-51.svg`}
                  alt="Toggle"
                  className="grouped-chevron"
                  style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
                <span className="grouped-client-name">{client.client_name}</span>
                <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.client_id) && (
                <div className="grouped-client-content">
                  {client.projects.map(project => (
                    <div key={project.project_id} className="grouped-project">
                      <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
                        <img
                          src={`${BASE}/icons/svg-52.svg`}
                          alt="Toggle"
                          className="grouped-chevron-sm"
                          style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                        />
                        <span className="grouped-project-name">{project.project_name}</span>
                        <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                      </button>
                      {expandedProjects.has(project.project_id) && (
                        <div className="grouped-project-content">
                          <div className="grouped-table-header">
                            <div className="grouped-col-step">STEP</div>
                            <div className="grouped-col-task">TASK</div>
                            <div className="grouped-col-status">STATUS</div>
                          </div>
                          {project.tasks.map(task => (
                            <div key={task.id} className="grouped-task-row">
                              <div className="grouped-col-step">
                                <span className="grouped-step-name">{task.step_name}</span>
                              </div>
                              <div className="grouped-col-task">
                                <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                                <span className="grouped-task-label">{task.task_type}</span>
                              </div>
                              <div className="grouped-col-status">
                                <button
                                  className={`status-btn ${task.status}`}
                                  onClick={() => handleStatusToggle(task)}
                                  disabled={updatingId === task.id}
                                >
                                  {updatingId === task.id ? 'Updating...' : task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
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
      <div className="grouped-pagination-bar">
        <div className="grouped-pagination-info">
          <span className="pagination-text">
            {data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients
          </span>
          <div className="page-size-select-wrap">
            <span className="pagination-text">Clients per page</span>
            <div className="page-size-select">
              <select
                value={clientsPerPage}
                onChange={(e) => {
                  setClientsPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="dropdown-icon" />
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}