import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_tasks_grouped, complete_task } from '../api-client';
import type { GroupedTasksResponse, ClientGroup, ProjectGroup, TaskInGroup, TaskStatus } from '../types';

const WorklistGroupedPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: { search?: string; clients_per_page?: number }) => {
    setLoading(true);
    try {
      const res = await list_tasks_grouped(params);
      setData(res);
      const clientIds = new Set(res.clients.map(c => c.id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      res.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({ clients_per_page: clientsPerPage });
  }, [clientsPerPage, loadData]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadData({ search: value, clients_per_page: clientsPerPage });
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

  const handleCompleteTask = async (taskId: string) => {
    setProcessingId(taskId);
    try {
      await complete_task(taskId);
      setToast('Task marked as completed');
      loadData({ search, clients_per_page: clientsPerPage });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'review';
      case 'approval': return 'approval';
      case 'input_required': return 'input-required';
      case 'completed': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/container-8.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn" type="button">
          <span style={{ width: 18, height: 18, display: 'block', background: 'transparent' }} />
        </button>
        <div className="view-toggle">
          <button
            className="view-toggle-btn"
            onClick={() => navigate('/worklist')}
            type="button"
          >
            <img src={`${BASE}/icons/button-33.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn active"
            type="button"
          >
            <img src={`${BASE}/icons/button-34.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="grouped-table-container">
        {loading ? (
          <div className="grouped-loading">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8, borderRadius: 8 }} />
            ))}
          </div>
        ) : !data || data.clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No tasks found</p>
            <p className="empty-state-text">No tasks assigned to you. Check back later or explore projects.</p>
          </div>
        ) : (
          data.clients.map((client: ClientGroup) => (
            <div key={client.id} className="client-group">
              <button
                className="client-header"
                onClick={() => toggleClient(client.id)}
                type="button"
              >
                <img
                  src={`${BASE}/icons/button-35.svg`}
                  alt="Toggle"
                  className="accordion-icon"
                  style={{ transform: expandedClients.has(client.id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
                <span className="client-name">{client.name}</span>
                <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
              </button>
              {expandedClients.has(client.id) && client.projects.map((project: ProjectGroup) => (
                <div key={project.id} className="project-group">
                  <button
                    className="project-header"
                    onClick={() => toggleProject(project.id)}
                    type="button"
                  >
                    <img
                      src={`${BASE}/icons/button-36.svg`}
                      alt="Toggle"
                      className="accordion-icon-sm"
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
                        <div className="task-col-action" />
                      </div>
                      {project.tasks.map((task: TaskInGroup) => (
                        <div key={task.id} className="task-row">
                          <div className="task-col-step">
                            <span className="task-step-name">{task.step_name}</span>
                          </div>
                          <div className="task-col-task">
                            <span className={`status-dot ${getStatusClass(task.status)}`} />
                            <span className="task-status-label">{getStatusLabel(task.status)}</span>
                          </div>
                          <div className="task-col-status">
                            {task.status === 'completed' ? (
                              <button className="completed-badge" type="button">
                                Completed
                              </button>
                            ) : (
                              <button
                                className="mark-complete-btn"
                                onClick={() => handleCompleteTask(task.id)}
                                disabled={processingId === task.id}
                                type="button"
                              >
                                {processingId === task.id ? 'Processing…' : 'Mark as Completed'}
                              </button>
                            )}
                          </div>
                          <div className="task-col-action" />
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
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {data?.total_tasks || 0} tasks across {data?.total_clients || 0} clients
          </span>
          <div className="pagination-select-wrapper">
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
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistGroupedPage;