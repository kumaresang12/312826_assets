import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks_tree, update_worklist_task_status } from '../api-client';
import type { WorklistTreeResponse, TreeClientItem, TreeProjectItem, TreeTaskItem, WorklistTreeParams, TaskStatus } from '../types';

export default function WorklistTreePage() {
  const [treeData, setTreeData] = useState<WorklistTreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTreeData = useCallback(async (params: WorklistTreeParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks_tree(params);
      setTreeData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTreeData({ clients_per_page: clientsPerPage });
  }, [clientsPerPage, loadTreeData]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTreeData({ search, clients_per_page: clientsPerPage });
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

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    try {
      await update_worklist_task_status(taskId, { status: newStatus });
      if (treeData) {
        const updatedClients = treeData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task =>
              task.id === taskId ? { ...task, status: newStatus } : task
            )
          }))
        }));
        setTreeData({ ...treeData, clients: updatedClients });
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeDotClass = (taskType: string) => {
    if (taskType === 'Review') return 'review';
    if (taskType === 'Approval') return 'approval';
    return 'input-required';
  };

  const totalTasks = treeData?.total_tasks ?? 0;
  const totalClients = treeData?.total_clients ?? 0;

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-48.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="toolbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn" onClick={() => {}}>
              <img src={`${BASE}/icons/svg-49.svg`} alt="table view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active" onClick={() => {}}>
              <img src={`${BASE}/icons/svg-50.svg`} alt="tree view" />
            </button>
          </div>
        </div>
        {error && <div className="error-message">{error}</div>}
        <div className="tree-container">
          {loading ? (
            <div className="tree-loading">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="tree-skeleton-row">
                  <div className="loading-skeleton" style={{ width: 200, height: 21 }} />
                </div>
              ))}
            </div>
          ) : !treeData || treeData.clients.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">No tasks found.</p>
            </div>
          ) : (
            treeData.clients.map((client) => (
              <div key={client.client_id} className="tree-client">
                <div className="tree-client-header" onClick={() => toggleClient(client.client_id)}>
                  <img
                    src={`${BASE}/icons/svg-51.svg`}
                    alt="expand"
                    className="tree-chevron"
                    style={{ transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                  />
                  <span className="tree-client-name">{client.client_name}</span>
                  <span className="tree-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
                </div>
                {expandedClients.has(client.client_id) && client.projects.map((project) => (
                  <div key={project.project_id} className="tree-project">
                    <div className="tree-project-header" onClick={() => toggleProject(project.project_id)}>
                      <img
                        src={`${BASE}/icons/svg-52.svg`}
                        alt="expand"
                        className="tree-chevron-small"
                        style={{ transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                      />
                      <span className="tree-project-name">{project.project_name}</span>
                      <span className="tree-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <>
                        <div className="tree-task-header">
                          <span className="tree-task-col-step">STEP</span>
                          <span className="tree-task-col-task">TASK</span>
                          <span className="tree-task-col-status">STATUS</span>
                        </div>
                        {project.tasks.map((task) => (
                          <div key={task.id} className="tree-task-row">
                            <span className="tree-task-step">{task.step_name}</span>
                            <div className="tree-task-type">
                              <span className={`task-status-dot ${getTaskTypeDotClass(task.task_type)}`} />
                              <span className="tree-task-type-text">{task.task_type}</span>
                            </div>
                            <div className="tree-task-status">
                              {task.status === 'completed' ? (
                                <button
                                  className="status-btn completed"
                                  onClick={() => handleStatusUpdate(task.id, 'pending')}
                                  disabled={updatingTaskId === task.id}
                                >
                                  Completed
                                </button>
                              ) : (
                                <button
                                  className="status-btn pending"
                                  onClick={() => handleStatusUpdate(task.id, 'completed')}
                                  disabled={updatingTaskId === task.id}
                                >
                                  {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                                </button>
                              )}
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
        <div className="tree-pagination">
          <div className="tree-pagination-info">
            <span className="pagination-text">{totalTasks} tasks across {totalClients} clients</span>
            <div className="pagination-per-page">
              <span className="pagination-text">Clients per page</span>
              <select
                className="pagination-select"
                value={clientsPerPage}
                onChange={(e) => setClientsPerPage(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}