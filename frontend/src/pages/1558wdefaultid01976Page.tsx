import React, { useState, useEffect, useCallback } from 'react';
import { get_worklist, get_clients, update_task_status, BASE } from '../api-client';
import type { WorklistResponse, WorklistParams, Client, TaskStatus, ViewMode, WorklistClient, WorklistProject, WorklistTask } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';

const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('flat');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>([]);
  const [pendingClients, setPendingClients] = useState<string[]>([]);
  const [pendingProjects, setPendingProjects] = useState<string[]>([]);
  const [pendingStatuses, setPendingStatuses] = useState<TaskStatus[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allStatusesSelected, setAllStatusesSelected] = useState(true);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const projectOptions = [
    { id: 'tech-reinvention', name: 'Technology Reinvention' },
    { id: 'sap-enhancement', name: 'SAP S/4HANA Enhancement' },
    { id: 'sap-optimization', name: 'SAP S/4HANA Optimization' },
    { id: 'sap-future', name: 'SAP S/4HANA Future' },
  ];

  const loadWorklist = useCallback(async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist({
        search: params.search || undefined,
        client_id: params.client_id?.length ? params.client_id : undefined,
        status: params.status?.length ? params.status : undefined,
        view: params.view || 'flat',
        page: params.page || 1,
        page_size: params.page_size || 10,
      });
      setWorklist(data);
      const initialExpanded: Record<string, boolean> = {};
      const initialProjects: Record<string, boolean> = {};
      data.items.forEach(client => {
        initialExpanded[client.id] = true;
        client.projects.forEach(project => {
          initialProjects[project.id] = true;
        });
      });
      setExpandedClients(initialExpanded);
      setExpandedProjects(initialProjects);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients();
      setClients(data.items);
    } catch (e) {
      console.error('Failed to load clients', e);
    }
  }, []);

  useEffect(() => {
    loadWorklist({ view, page, page_size: pageSize });
    loadClients();
  }, [loadWorklist, loadClients, view, page, pageSize]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadWorklist({ search, client_id: selectedClients, status: selectedStatuses, view, page, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleViewChange = (newView: ViewMode) => {
    setView(newView);
  };

  const openFilterPanel = () => {
    setPendingClients([...selectedClients]);
    setPendingProjects([...selectedProjects]);
    setPendingStatuses([...selectedStatuses]);
    setAllClientsSelected(selectedClients.length === 0);
    setAllProjectsSelected(selectedProjects.length === 0);
    setAllStatusesSelected(selectedStatuses.length === 0);
    setIsFilterOpen(true);
  };

  const closeFilterPanel = () => {
    setIsFilterOpen(false);
  };

  const toggleAllClients = () => {
    if (allClientsSelected) {
      setAllClientsSelected(false);
    } else {
      setAllClientsSelected(true);
      setPendingClients([]);
    }
  };

  const togglePendingClient = (clientId: string) => {
    setAllClientsSelected(false);
    setPendingClients(prev => prev.includes(clientId) ? prev.filter(c => c !== clientId) : [...prev, clientId]);
  };

  const toggleAllProjects = () => {
    if (allProjectsSelected) {
      setAllProjectsSelected(false);
    } else {
      setAllProjectsSelected(true);
      setPendingProjects([]);
    }
  };

  const togglePendingProject = (projectId: string) => {
    setAllProjectsSelected(false);
    setPendingProjects(prev => prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]);
  };

  const toggleAllStatuses = () => {
    if (allStatusesSelected) {
      setAllStatusesSelected(false);
    } else {
      setAllStatusesSelected(true);
      setPendingStatuses([]);
    }
  };

  const togglePendingStatus = (status: TaskStatus) => {
    setAllStatusesSelected(false);
    setPendingStatuses(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]);
  };

  const applyFilters = () => {
    setSelectedClients(allClientsSelected ? [] : pendingClients);
    setSelectedProjects(allProjectsSelected ? [] : pendingProjects);
    setSelectedStatuses(allStatusesSelected ? [] : pendingStatuses);
    loadWorklist({
      search,
      client_id: allClientsSelected ? [] : pendingClients,
      status: allStatusesSelected ? [] : pendingStatuses,
      view,
      page,
      page_size: pageSize
    });
    setIsFilterOpen(false);
  };

  const clearFilters = () => {
    setPendingClients([]);
    setPendingProjects([]);
    setPendingStatuses([]);
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllStatusesSelected(true);
  };

  const totalFilterCount = (allClientsSelected ? 0 : pendingClients.length) +
    (allProjectsSelected ? 0 : pendingProjects.length) +
    (allStatusesSelected ? 0 : pendingStatuses.length);

  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      setToast('Task marked as completed');
      loadWorklist({ search, client_id: selectedClients, status: selectedStatuses, view, page, page_size: pageSize });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setPageSize(newSize);
    setPage(1);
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

  const renderFlatTableRow = (task: { client_name: string; project_name: string; step_name: string; phase_name: string | null; status: TaskStatus; id: string }) => (
    <div key={task.id} className="flat-table-row">
      <div className="flat-col client-col">
        <span className="flat-client-name">{task.client_name}</span>
      </div>
      <div className="flat-col project-col">
        <span className="flat-project-name">{task.project_name}</span>
      </div>
      <div className="flat-col step-col">
        <span className="flat-step-name">{task.phase_name ? `${task.phase_name} / ${task.step_name}` : task.step_name}</span>
      </div>
      <div className="flat-col task-col">
        <div className="task-status-inline">
          <span className={`status-dot ${getStatusClass(task.status)}`} />
          <span className="status-text-inline">{task.status}</span>
        </div>
      </div>
      <div className="flat-col status-col">
        {task.status === 'Completed' ? (
          <span className="completed-badge-flat">
            Completed
            <img src={`${BASE}/icons/svg-66.svg`} alt="check" className="completed-check-icon" />
          </span>
        ) : (
          <button
            className="mark-completed-btn-flat"
            onClick={() => handleMarkCompleted(task.id)}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="flat-col actions-col" />
    </div>
  );

  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.id} className="task-row">
      <div className="task-col-step">
        <span className="task-step-name">{task.phase_name ? `${task.phase_name} / ${task.step_name}` : task.step_name}</span>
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
            className="mark-completed-btn"
            onClick={() => handleMarkCompleted(task.id)}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="task-col-actions" />
    </div>
  );

  const renderProject = (project: WorklistProject) => (
    <div key={project.id} className="project-group">
      <button className="project-header" onClick={() => toggleProjectExpand(project.id)}>
        <img
          src={`${BASE}/icons/svg-4.svg`}
          alt="expand"
          className={`project-expand-icon ${expandedProjects[project.id] ? 'expanded' : ''}`}
          style={{ width: 14, height: 14 }}
        />
        <span className="project-name">{project.name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expandedProjects[project.id] && (
        <>
          <div className="task-table-header">
            <div className="task-col-step"><span className="task-header-text">STEP</span></div>
            <div className="task-col-task"><span className="task-header-text">TASK</span></div>
            <div className="task-col-status"><span className="task-header-text">STATUS</span></div>
            <div className="task-col-actions" />
          </div>
          {project.tasks.map(renderTaskRow)}
        </>
      )}
    </div>
  );

  const renderClient = (client: WorklistClient) => (
    <div key={client.id} className="client-group">
      <button className="client-header" onClick={() => toggleClientExpand(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt="expand"
          className={`client-expand-icon ${expandedClients[client.id] ? 'expanded' : ''}`}
          style={{ width: 16, height: 16 }}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.id] && client.projects.map(renderProject)}
    </div>
  );

  const renderSkeleton = () => (
    <div style={{ padding: 20 }}>
      {[1, 2, 3].map(i => (
        <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
      ))}
    </div>
  );

  const flatTasks = worklist?.items.flatMap(client =>
    client.projects.flatMap(project =>
      project.tasks.map(task => ({
        ...task,
        client_name: client.name,
        project_name: project.name,
      }))
    )
  ) || [];

  const pagination = worklist?.pagination;
  const totalItems = pagination?.total_items || 0;
  const totalPages = pagination?.total_pages || 1;
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'filter-btn-active' : ''}`} onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-btn ${view === 'hierarchical' ? 'active' : ''}`} onClick={() => handleViewChange('hierarchical')}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-divider" />
          <button className={`view-btn ${view === 'flat' ? 'active' : ''}`} onClick={() => handleViewChange('flat')}>
            <img src={`${BASE}/icons/svg-60.svg`} alt="grid" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="worklist-container" style={{ position: 'relative' }}>
        {loading && renderSkeleton()}
        {error && <div className="empty-state" style={{ color: 'var(--color-input-required)' }}>{error}</div>}
        {!loading && !error && worklist && view === 'flat' && (
          <>
            <div className="flat-table-header">
              <div className="flat-col client-col">
                <span className="flat-header-text">Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
              </div>
              <div className="flat-col project-col">
                <span className="flat-header-text">Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
              </div>
              <div className="flat-col step-col">
                <span className="flat-header-text">Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
              </div>
              <div className="flat-col task-col">
                <span className="flat-header-text">Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
              </div>
              <div className="flat-col status-col">
                <span className="flat-header-text">Status</span>
              </div>
              <div className="flat-col actions-col" />
            </div>
            {flatTasks.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              flatTasks.map(renderFlatTableRow)
            )}
          </>
        )}
        {!loading && !error && worklist && view === 'hierarchical' && worklist.items.length === 0 && (
          <div className="empty-state">No tasks found.</div>
        )}
        {!loading && !error && worklist && view === 'hierarchical' && worklist.items.map(renderClient)}
        {isFilterOpen && (
          <div className="filter-panel-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-divider" />
            <div className="filter-dropdown-body">
              <div className="filter-dropdown-column">
                <span className="filter-column-label">CLIENT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <div className={`custom-checkbox ${allClientsSelected ? 'checked' : ''}`} onClick={toggleAllClients}>
                      {allClientsSelected && <span className="checkmark">✓</span>}
                    </div>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {clients.map(client => (
                    <label key={client.id} className="filter-checkbox-item">
                      <div
                        className={`custom-checkbox ${!allClientsSelected && pendingClients.includes(client.id) ? 'checked' : ''}`}
                        onClick={() => togglePendingClient(client.id)}
                      >
                        {!allClientsSelected && pendingClients.includes(client.id) && <span className="checkmark">✓</span>}
                      </div>
                      <span className="filter-checkbox-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-dropdown-column">
                <span className="filter-column-label">PROJECT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <div className={`custom-checkbox ${allProjectsSelected ? 'checked' : ''}`} onClick={toggleAllProjects}>
                      {allProjectsSelected && <span className="checkmark">✓</span>}
                    </div>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {projectOptions.map(project => (
                    <label key={project.id} className="filter-checkbox-item">
                      <div
                        className={`custom-checkbox ${!allProjectsSelected && pendingProjects.includes(project.id) ? 'checked' : ''}`}
                        onClick={() => togglePendingProject(project.id)}
                      >
                        {!allProjectsSelected && pendingProjects.includes(project.id) && <span className="checkmark">✓</span>}
                      </div>
                      <span className="filter-checkbox-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-dropdown-column">
                <span className="filter-column-label">TASK</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <div className={`custom-checkbox ${allStatusesSelected ? 'checked' : ''}`} onClick={toggleAllStatuses}>
                      {allStatusesSelected && <span className="checkmark">✓</span>}
                    </div>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {TASK_STATUS_OPTIONS.map(status => (
                    <label key={status} className="filter-checkbox-item">
                      <div
                        className={`custom-checkbox ${!allStatusesSelected && pendingStatuses.includes(status) ? 'checked' : ''}`}
                        onClick={() => togglePendingStatus(status)}
                      >
                        {!allStatusesSelected && pendingStatuses.includes(status) && <span className="checkmark">✓</span>}
                      </div>
                      <span className="filter-checkbox-label">{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-dropdown-divider" />
            <div className="filter-dropdown-footer">
              <button className="clear-all-btn" onClick={clearFilters}>Clear All</button>
              <button className="apply-btn" onClick={applyFilters}>
                Apply{totalFilterCount > 0 ? `(${totalFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-footer">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="page-size-select">
            <span className="pagination-text">Results per page</span>
            <div className="page-size-dropdown">
              <span className="page-size-value">{pageSize}</span>
              <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="page-size-icon" style={{ width: 12, height: 12 }} />
              <select className="page-size-native" value={pageSize} onChange={handlePageSizeChange}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <img src={`${BASE}/icons/svg-77.svg`} alt="prev" className="pagination-arrow" />
          </button>
          {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(num => (
            <button
              key={num}
              className={`pagination-btn pagination-btn-num ${page === num ? 'active' : ''}`}
              onClick={() => setPage(num)}
            >
              {num}
            </button>
          ))}
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            <img src={`${BASE}/icons/svg-78.svg`} alt="next" className="pagination-arrow" />
          </button>
        </div>
      </div>
      {isFilterOpen && <div className="filter-backdrop" onClick={closeFilterPanel} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;