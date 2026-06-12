import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedTasksResponse, ClientTaskGroup, ProjectTaskGroup, Task, TaskStatus } from '../types';
export default function WorklistGroupedPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped({
        search: search || undefined,
        clients_per_page: clientsPerPage,
        page,
      });
      setData(response);
      const clientIds = new Set(response.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      response.clients.forEach(c => {
        c.projects.forEach(p => projectIds.add(p.project_id));
      });
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, clientsPerPage, page]);
  useEffect(() => {
    loadData();
  }, [loadData]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleClientsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setClientsPerPage(Number(e.target.value));
    setPage(1);
  };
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
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t =>
                t.id === task.id ? { ...t, status: newStatus } : t
              ),
            })),
          })),
        };
      });
    } catch (e) {
      console.error('Failed to update task:', e);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypeDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="grouped-container">
        {loading ? (
          <div style={{ padding: 24 }}>
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
            ))}
          </div>
        ) : error ? (
          <div className="error-state">
            <p className="error-text">Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={loadData}>Retry</button>
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</p>
          </div>
        ) : (
          data.clients.map((client: ClientTaskGroup) => (
            <div key={client.client_id} className="client-accordion">
              <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                <img src={`${BASE}/icons/svg-51.svg`} alt="Toggle" className="client-header-icon" style={{ width: 16, height: 16 }} />
                <span className="client-header-name">{client.client_name}</span>
                <span className="client-header-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </div>
              {expandedClients.has(client.client_id) && (
                client.projects.map((project: ProjectTaskGroup) => (
                  <div key={project.project_id} className="project-accordion">
                    <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                      <img src={`${BASE}/icons/svg-52.svg`} alt="Toggle" className="project-header-icon" style={{ width: 14, height: 14 }} />
                      <span className="project-header-name">{project.project_name}</span>
                      <span className="project-header-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <>
                        <div className="task-table-header">
                          <span className="task-table-header-cell task-table-header-step">STEP</span>
                          <span className="task-table-header-cell task-table-header-task">TASK</span>
                          <span className="task-table-header-cell task-table-header-status">STATUS</span>
                        </div>
                        {project.tasks.map((task: Task) => (
                          <div key={task.id} className="grouped-task-row">
                            <span className="grouped-task-step">{task.step_name}</span>
                            <div className="grouped-task-type">
                              <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                              <span className="task-type-text">{task.task_type}</span>
                            </div>
                            <div className="grouped-task-status">
                              <button
                                className={`status-btn ${task.status}`}
                                onClick={() => handleStatusToggle(task)}
                                disabled={updatingTask === task.id}
                              >
                                {task.status === 'completed' ? 'Completed' : 'Mark as Completed'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          ))
        )}
      </div>
      <div className="grouped-pagination">
        <span className="grouped-pagination-text">
          {data ? `${data.total_tasks} tasks across ${data.total_clients} clients` : ''}
        </span>
        <div className="grouped-pagination-select">
          <span className="grouped-pagination-text">Clients per page</span>
          <select
            className="clients-per-page-select"
            value={clientsPerPage}
            onChange={handleClientsPerPageChange}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </>
  );
}