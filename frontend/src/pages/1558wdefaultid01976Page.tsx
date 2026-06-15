import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks_grouped, update_task_status } from '../api-client';
import type { GroupedWorklistResponse, GroupedClient, GroupedProject, GroupedTaskItem } from '../types';

const WorklistGroupedPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedWorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: { search?: string; clients_per_page?: number }) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_worklist_tasks_grouped(params);
      setData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(client => {
        client.projects.forEach(project => {
          allProjectIds.add(project.project_id);
        });
      });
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
      loadData({ search: search || undefined, clients_per_page: clientsPerPage });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const handleStatusToggle = async (task: GroupedTaskItem) => {
    setUpdatingTask(task.id);
    try {
      const updated = await update_task_status(task.id, { is_completed: !task.is_completed });
      if (data) {
        const newClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, is_completed: updated.is_completed } : t)
          }))
        }));
        setData({ ...data, clients: newClients });
      }
      setToast(updated.is_completed ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="page-content">
          <div className="error-state">
            <p className="error-state-text">Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={() => loadData({ clients_per_page: clientsPerPage })}>Retry</button>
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
        <div className="search-bar">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
              <img src={`${BASE}/icons/svg-49.svg`} alt="List" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active" onClick={() => navigate('/worklist/grouped')}>
              <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped" />
            </button>
          </div>
        </div>
        <div className="grouped-worklist-container">
          {loading ? (
            <div style={{ padding: 24 }}>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
              ))}
            </div>
          ) : !data || data.clients.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">No tasks found.</p>
            </div>
          ) : (
            data.clients.map((client: GroupedClient) => (
              <div key={client.client_id} className="client-accordion">
                <button className="client-accordion-header" onClick={() => toggleClient(client.client_id)}>
                  <img src={`${BASE}/icons/svg-51.svg`} alt="Expand" className="accordion-chevron" style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                  <span className="client-name-text">{client.client_name}</span>
                  <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </button>
                {expandedClients.has(client.client_id) && (
                  <div className="client-accordion-content">
                    {client.projects.map((project: GroupedProject) => (
                      <div key={project.project_id} className="project-accordion">
                        <button className="project-accordion-header" onClick={() => toggleProject(project.project_id)}>
                          <img src={`${BASE}/icons/svg-52.svg`} alt="Expand" className="accordion-chevron-sm" style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                          <span className="project-name-text">{project.project_name}</span>
                          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                        </button>
                        {expandedProjects.has(project.project_id) && (
                          <div className="project-accordion-content">
                            <div className="task-table-header">
                              <div className="task-table-col-step">STEP</div>
                              <div className="task-table-col-task">TASK</div>
                              <div className="task-table-col-status">STATUS</div>
                              <div className="task-table-col-action"></div>
                            </div>
                            {project.tasks.map((task: GroupedTaskItem) => (
                              <div key={task.id} className="task-row">
                                <div className="task-table-col-step">
                                  <span className="step-name-text">{task.step_name}</span>
                                </div>
                                <div className="task-table-col-task">
                                  <div className="task-type">
                                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                                    <span className="task-type-text">{task.task_type}</span>
                                  </div>
                                </div>
                                <div className="task-table-col-status">
                                  <button
                                    className={`status-btn ${task.is_completed ? 'completed' : 'pending'}`}
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingTask === task.id}
                                  >
                                    {task.is_completed ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                                  </button>
                                </div>
                                <div className="task-table-col-action"></div>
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
        {!loading && data && data.clients.length > 0 && (
          <div className="grouped-pagination">
            <div className="grouped-pagination-info">
              <span className="pagination-text">{data.total_tasks} tasks across {data.total_clients} clients</span>
              <div className="pagination-per-page">
                <span className="pagination-text">Clients per page</span>
                <select className="pagination-select" value={clientsPerPage} onChange={(e) => setClientsPerPage(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistGroupedPage;