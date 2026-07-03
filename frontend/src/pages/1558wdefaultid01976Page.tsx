import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_clients, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistListParams, Client, TaskStatus, WorklistClient, WorklistProject, WorklistTask } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';

interface ProjectOption {
  id: string;
  name: string;
}

const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'hierarchical' | 'flat'>('flat');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [allClientsChecked, setAllClientsChecked] = useState(true);
  const [allProjectsChecked, setAllProjectsChecked] = useState(true);
  const [allTasksChecked, setAllTasksChecked] = useState(true);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const projectOptions: ProjectOption[] = [
    { id: 'tech-reinvention', name: 'Technology Reinvention' },
    { id: 'sap-enhancement', name: 'SAP S/4HANA Enhancement' },
    { id: 'sap-optimization', name: 'SAP S/4HANA Optimization' },
    { id: 'sap-future', name: 'SAP S/4HANA Future' },
  ];

  const loadWorklist = useCallback(async (params: WorklistListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_worklist({
        ...params,
        view,
        page,
        page_size: pageSize,
      });
      setWorklist(data);
      if (data.items) {
        const expanded: Record<string, boolean> = {};
        const projectExpanded: Record<string, boolean> = {};
        data.items.forEach((client: WorklistClient) => {
          expanded[client.id] = true;
          client.projects.forEach((project: WorklistProject) => {
            projectExpanded[project.id] = true;
          });
        });
        setExpandedClients(expanded);
        setExpandedProjects(projectExpanded);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [view, page, pageSize]);

  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients();
      setClients(data.items || []);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  }, []);

  useEffect(() => {
    loadWorklist();
    loadClients();
  }, [loadWorklist, loadClients]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadWorklist({ search: value, client_id: selectedClients, status: selectedStatuses });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleViewChange = (newView: 'hierarchical' | 'flat') => {
    setView(newView);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setPage(1);
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleMarkComplete = async (taskId: string) => {
    setUpdatingTaskId(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      setToast({ message: 'Task marked as completed', type: 'success' });
      loadWorklist({ search, client_id: selectedClients, status: selectedStatuses });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleAllClientsChange = () => {
    if (allClientsChecked) {
      setAllClientsChecked(false);
      setSelectedClients([]);
    } else {
      setAllClientsChecked(true);
      setSelectedClients([]);
    }
  };

  const handleClientFilter = (clientId: string) => {
    setAllClientsChecked(false);
    setSelectedClients(prev =>
      prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
    );
  };

  const handleAllProjectsChange = () => {
    if (allProjectsChecked) {
      setAllProjectsChecked(false);
      setSelectedProjects([]);
    } else {
      setAllProjectsChecked(true);
      setSelectedProjects([]);
    }
  };

  const handleProjectFilter = (projectId: string) => {
    setAllProjectsChecked(false);
    setSelectedProjects(prev =>
      prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
    );
  };

  const handleAllTasksChange = () => {
    if (allTasksChecked) {
      setAllTasksChecked(false);
      setSelectedStatuses([]);
    } else {
      setAllTasksChecked(true);
      setSelectedStatuses([]);
    }
  };

  const handleStatusFilter = (status: string) => {
    setAllTasksChecked(false);
    setSelectedStatuses(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const handleApplyFilters = () => {
    loadWorklist({ search, client_id: selectedClients, status: selectedStatuses });
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedStatuses([]);
    setAllClientsChecked(true);
    setAllProjectsChecked(true);
    setAllTasksChecked(true);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Completed': return 'completed';
      case 'Input Required': return 'input-required';
      case 'Approval': return 'approval';
      default: return '';
    }
  };

  const filterCount = selectedClients.length + selectedProjects.length + selectedStatuses.length;

  const renderFlatTableRow = (task: WorklistTask, clientName: string, projectName: string) => (
    <div key={task.id} className="flat-table-row">
      <div className="flat-col client-col">
        <span className="flat-cell-text bold">{clientName}</span>
      </div>
      <div className="flat-col project-col">
        <span className="flat-cell-text muted">{projectName}</span>
      </div>
      <div className="flat-col step-col">
        <span className="flat-cell-text muted">{task.step_name}</span>
      </div>
      <div className="flat-col task-col">
        <div className="task-status-inline">
          <span className={`status-dot ${getStatusClass(task.status)}`} />
          <span className="status-text">{task.status}</span>
        </div>
      </div>
      <div className="flat-col status-col">
        {task.status === 'Completed' ? (
          <span className="completed-badge-with-icon">
            <span>Completed</span>
            <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: '13px', height: '13px' }} />
          </span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="flat-col action-col" />
    </div>
  );

  const renderFlatTable = () => {
    if (!worklist?.items) return null;
    const rows: React.ReactNode[] = [];
    worklist.items.forEach((client: WorklistClient) => {
      client.projects.forEach((project: WorklistProject) => {
        project.tasks.forEach((task: WorklistTask) => {
          rows.push(renderFlatTableRow(task, client.name, project.name));
        });
      });
    });
    return rows;
  };

  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.id} className="task-row">
      <div className="task-col-step">
        <span className="task-step-name">
          {task.phase_name ? `${task.phase_name} / ${task.name}` : task.name}
        </span>
      </div>
      <div className="task-col-task">
        <div className="task-status">
          <span className={`status-dot ${getStatusClass(task.status)}`} />
          <span className="status-text">{task.status}</span>
        </div>
      </div>
      <div className="task-col-status">
        {task.status === 'Completed' ? (
          <span className="completed-badge">Completed</span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={updatingTaskId === task.id}
          >
            {updatingTaskId === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="task-col-action" />
    </div>
  );

  const renderProjectGroup = (project: WorklistProject) => (
    <div key={project.id} className="project-group">
      <button className="project-header" onClick={() => toggleProject(project.id)}>
        <img
          src={`${BASE}/icons/svg-4.svg`}
          alt=""
          className={`project-chevron ${!expandedProjects[project.id] ? 'collapsed' : ''}`}
        />
        <span className="project-name">{project.name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expandedProjects[project.id] && (
        <>
          <div className="task-table-header">
            <div className="task-col-step"><span className="col-header">STEP</span></div>
            <div className="task-col-task"><span className="col-header">TASK</span></div>
            <div className="task-col-status"><span className="col-header">STATUS</span></div>
            <div className="task-col-action" />
          </div>
          {project.tasks.map(renderTaskRow)}
        </>
      )}
    </div>
  );

  const renderClientGroup = (client: WorklistClient) => (
    <div key={client.id} className="client-group">
      <button className="client-header" onClick={() => toggleClient(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt=""
          className={`client-chevron ${!expandedClients[client.id] ? 'collapsed' : ''}`}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.id] && client.projects.map(renderProjectGroup)}
    </div>
  );

  const totalPages = worklist?.pagination?.total_pages || 1;

  if (error) {
    return (
      <div className="page-container">
        <div className="worklist-header">
          <h1 className="worklist-title">My Worklist</h1>
          <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-content">
          <div className="task-list">
            <div className="empty-state">Error: {error}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button 
          className={`filter-btn ${isFilterOpen ? 'active' : ''}`} 
          onClick={() => setIsFilterOpen(!isFilterOpen)} 
          aria-label="Filter"
        >
          <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-btn ${view === 'hierarchical' ? 'active' : ''}`}
            onClick={() => handleViewChange('hierarchical')}
            aria-label="List view"
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="" />
          </button>
          <span className="view-divider" />
          <button
            className={`view-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewChange('flat')}
            aria-label="Table view"
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="" />
          </button>
        </div>
      </div>

      <div className="worklist-content" style={{ position: 'relative' }}>
        {loading ? (
          <div className="task-list">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton-row loading-skeleton" />
            ))}
          </div>
        ) : view === 'flat' ? (
          <div className="task-list flat-view">
            <div className="flat-table-header">
              <div className="flat-col client-col">
                <span className="col-header-text">Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px' }} />
              </div>
              <div className="flat-col project-col">
                <span className="col-header-text">Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px' }} />
              </div>
              <div className="flat-col step-col">
                <span className="col-header-text">Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px' }} />
              </div>
              <div className="flat-col task-col">
                <span className="col-header-text">Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" style={{ width: '12px', height: '12px' }} />
              </div>
              <div className="flat-col status-col">
                <span className="col-header-text">Status</span>
              </div>
              <div className="flat-col action-col" />
            </div>
            {worklist?.items && worklist.items.length > 0 ? (
              renderFlatTable()
            ) : (
              <div className="empty-state">No tasks found.</div>
            )}
          </div>
        ) : worklist?.items && worklist.items.length > 0 ? (
          <div className="task-list">
            {worklist.items.map(renderClientGroup)}
          </div>
        ) : (
          <div className="task-list">
            <div className="empty-state">No tasks found.</div>
          </div>
        )}

        {/* Filter Panel Overlay */}
        {isFilterOpen && (
          <div className="filter-panel-overlay">
            <div className="filter-panel-header-row">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-body">
              <div className="filter-column">
                <span className="filter-column-label">CLIENT</span>
                <div className="filter-options-list">
                  <label className="filter-option-row">
                    <span className={`custom-checkbox ${allClientsChecked ? 'checked' : ''}`}>
                      {allClientsChecked && <span className="checkmark">✓</span>}
                    </span>
                    <input
                      type="checkbox"
                      checked={allClientsChecked}
                      onChange={handleAllClientsChange}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {clients.map(client => (
                    <label key={client.id} className="filter-option-row">
                      <span className={`custom-checkbox ${selectedClients.includes(client.id) ? 'checked' : ''}`}>
                        {selectedClients.includes(client.id) && <span className="checkmark">✓</span>}
                      </span>
                      <input
                        type="checkbox"
                        checked={selectedClients.includes(client.id)}
                        onChange={() => handleClientFilter(client.id)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-option-text">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column">
                <span className="filter-column-label">PROJECT</span>
                <div className="filter-options-list">
                  <label className="filter-option-row">
                    <span className={`custom-checkbox ${allProjectsChecked ? 'checked' : ''}`}>
                      {allProjectsChecked && <span className="checkmark">✓</span>}
                    </span>
                    <input
                      type="checkbox"
                      checked={allProjectsChecked}
                      onChange={handleAllProjectsChange}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {projectOptions.map(project => (
                    <label key={project.id} className="filter-option-row">
                      <span className={`custom-checkbox ${selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                        {selectedProjects.includes(project.id) && <span className="checkmark">✓</span>}
                      </span>
                      <input
                        type="checkbox"
                        checked={selectedProjects.includes(project.id)}
                        onChange={() => handleProjectFilter(project.id)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-option-text">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column">
                <span className="filter-column-label">TASK</span>
                <div className="filter-options-list">
                  <label className="filter-option-row">
                    <span className={`custom-checkbox ${allTasksChecked ? 'checked' : ''}`}>
                      {allTasksChecked && <span className="checkmark">✓</span>}
                    </span>
                    <input
                      type="checkbox"
                      checked={allTasksChecked}
                      onChange={handleAllTasksChange}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-option-text">All</span>
                  </label>
                  {TASK_STATUS_OPTIONS.filter(s => s !== 'Completed').map(status => (
                    <label key={status} className="filter-option-row">
                      <span className={`custom-checkbox ${selectedStatuses.includes(status) ? 'checked' : ''}`}>
                        {selectedStatuses.includes(status) && <span className="checkmark">✓</span>}
                      </span>
                      <input
                        type="checkbox"
                        checked={selectedStatuses.includes(status)}
                        onChange={() => handleStatusFilter(status)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-option-text">{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{filterCount > 0 ? `(${filterCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="worklist-footer">
        <div className="footer-summary">
          <span className="summary-text">
            Showing 1–{Math.min(pageSize, worklist?.summary?.total_tasks || 0)} of {worklist?.summary?.total_tasks || 0} results
          </span>
          <div className="page-size-control">
            <span className="page-size-label">Results per page</span>
            <select className="page-size-select" value={pageSize} onChange={handlePageSizeChange}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button 
            className="pagination-btn prev" 
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" style={{ width: '16px', height: '16px' }} />
          </button>
          <button 
            className={`pagination-btn number ${page === 1 ? 'active' : ''}`}
            onClick={() => setPage(1)}
          >
            1
          </button>
          {totalPages > 1 && (
            <button 
              className={`pagination-btn number ${page === 2 ? 'active' : ''}`}
              onClick={() => setPage(2)}
            >
              2
            </button>
          )}
          <button 
            className="pagination-btn next"
            disabled={page >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>

      <footer className="page-footer">
        <p className="copyright">© 2026 Accenture. All rights reserved.</p>
      </footer>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* AI Chat Button */}
      <button className="ai-chat-btn" aria-label="AI Chat">
        <div style={{ width: '28px', height: '28px', background: 'rgba(255,255,255,0.9)', borderRadius: '50%' }} />
      </button>
    </div>
  );
};

export default WorklistPage;