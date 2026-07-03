import React, { useState, useEffect, useCallback } from 'react';
import { get_worklist, mark_task_completed, BASE } from '../api-client';
import type { WorklistResponse, WorklistClient, WorklistProject, WorklistTask, WorklistParams } from '../types';

const WorklistPage: React.FC = () => {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist(params);
      setData(response);
      const clientIds: Record<string, boolean> = {};
      const projectIds: Record<string, boolean> = {};
      response.clients.forEach(client => {
        clientIds[client.id] = true;
        client.projects.forEach(project => {
          projectIds[project.id] = true;
        });
      });
      setExpandedClients(clientIds);
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData({ search: search || undefined, page, page_size: pageSize });
  }, [page, pageSize, loadData]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadData({ search: value || undefined, page: 1, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleMarkCompleted = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await mark_task_completed(taskId);
      setToast('Task marked as completed');
      if (data) {
        const updatedClients = data.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task =>
              task.id === taskId ? { ...task, status: 'Completed' as const, can_complete: false } : task
            )
          }))
        }));
        setData({ ...data, clients: updatedClients });
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const getStatusClass = (status: string): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Completed': return 'completed';
      case 'Input Required': return 'input-required';
      case 'Approval': return 'approval';
      default: return 'review';
    }
  };

  const renderTaskRow = (task: WorklistTask) => {
    const isCompleted = task.status === 'Completed';
    const canComplete = task.can_complete !== false && !isCompleted;
    return (
      <div key={task.id} className="task-row">
        <div className="task-cell step">{task.phase_name} / {task.step_name}</div>
        <div className="task-cell task">
          <span className={`status-indicator ${getStatusClass(task.status)}`} />
          <span className="status-text">{task.status}</span>
        </div>
        <div className="task-cell status">
          {isCompleted ? (
            <button className="btn-completed">Completed</button>
          ) : canComplete ? (
            <button
              className="btn-mark-completed"
              onClick={() => handleMarkCompleted(task.id)}
              disabled={completingTask === task.id}
            >
              {completingTask === task.id ? 'Completing…' : 'Mark as Completed'}
            </button>
          ) : (
            <button className="btn-mark-completed" disabled>Mark as Completed</button>
          )}
        </div>
        <div className="task-cell actions" />
      </div>
    );
  };

  const renderProject = (project: WorklistProject) => {
    const isExpanded = expandedProjects[project.id];
    return (
      <div key={project.id} className="project-accordion">
        <div className="project-header" onClick={() => toggleProject(project.id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt="chevron"
            className={`project-chevron ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="project-name">{project.project_name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </div>
        {isExpanded && (
          <div className="task-table">
            <div className="task-table-header">
              <span className="task-table-header-cell step">STEP</span>
              <span className="task-table-header-cell task">TASK</span>
              <span className="task-table-header-cell status">STATUS</span>
              <span className="task-table-header-cell actions" />
            </div>
            {project.tasks.map(renderTaskRow)}
          </div>
        )}
      </div>
    );
  };

  const renderClient = (client: WorklistClient) => {
    const isExpanded = expandedClients[client.id];
    return (
      <div key={client.id} className="client-accordion">
        <div className="client-header" onClick={() => toggleClient(client.id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt="chevron"
            className={`client-chevron ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="client-name">{client.client_name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </div>
        {isExpanded && (
          <div className="client-projects">
            {client.projects.map(renderProject)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="toolbar-btn">
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? '' : 'active'}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-1.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grid' ? '' : 'active'}`}
            onClick={() => setViewMode('grid')}
          >
            <img src={`${BASE}/icons/svg-2.svg`} alt="grid" />
          </button>
        </div>
      </div>
      {loading && (
        <div className="loading-spinner">Loading...</div>
      )}
      {error && (
        <div className="empty-state">
          <span className="empty-state-text">Error: {error}</span>
        </div>
      )}
      {!loading && !error && data && (
        <>
          <div className="worklist-container">
            {data.clients.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-text">No tasks found.</span>
              </div>
            ) : (
              data.clients.map(renderClient)
            )}
          </div>
          <div className="pagination-footer">
            <span className="pagination-summary">
              {data.total_tasks} tasks across {data.total_clients} clients
            </span>
            <div className="pagination-page-size">
              <span className="pagination-page-size-label">Clients per page</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </>
      )}
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;