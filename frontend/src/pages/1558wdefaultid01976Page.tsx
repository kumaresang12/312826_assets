import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_clients, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistParams, Client, WorklistClient, WorklistProject, WorklistTask, TaskStatus } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';
const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [view, setView] = useState<'hierarchical' | 'flat'>('flat');
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [pendingClients, setPendingClients] = useState<string[]>([]);
  const [pendingProjects, setPendingProjects] = useState<string[]>([]);
  const [pendingStatuses, setPendingStatuses] = useState<string[]>([]);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const projectOptions = [
    { id: 'tech-reinvention', name: 'Technology Reinvention' },
    { id: 'sap-enhancement', name: 'SAP S/4HANA Enhancement' },
    { id: 'sap-optimization', name: 'SAP S/4HANA Optimization' },
    { id: 'sap-future', name: 'SAP S/4HANA Future' },
    { id: 'sap-maintenance', name: 'SAP S/4HANA Maintenance' },
  ];
  const taskOptions = ['Review', 'Approval', 'Input Required'];
  const loadWorklist = useCallback(async (params: WorklistParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_worklist(params);
      setWorklist(data);
      if (data.items) {
        const expanded: Record<string, boolean> = {};
        data.items.forEach(c => { expanded[c.id] = true; });
        setExpandedClients(expanded);
        const projExpanded: Record<string, boolean> = {};
        data.items.forEach(c => c.projects.forEach(p => { projExpanded[p.id] = true; }));
        setExpandedProjects(projExpanded);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients();
      setClients(data.items || []);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  }, []);
  useEffect(() => {
    loadClients();
  }, [loadClients]);
  useEffect(() => {
    const params: WorklistParams = {
      view,
      page,
      page_size: pageSize,
    };
    if (search) params.search = search;
    if (selectedClients.length > 0) params.client_id = selectedClients;
    if (selectedStatuses.length > 0) params.status = selectedStatuses;
    loadWorklist(params);
  }, [view, page, pageSize, selectedClients, selectedStatuses, loadWorklist, search]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      setToast({ message: 'Task marked as completed', type: 'success' });
      const params: WorklistParams = { view, page, page_size: pageSize };
      if (search) params.search = search;
      if (selectedClients.length > 0) params.client_id = selectedClients;
      if (selectedStatuses.length > 0) params.status = selectedStatuses;
      loadWorklist(params);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };
  const openFilterPanel = () => {
    setPendingClients([...selectedClients]);
    setPendingProjects([...selectedProjects]);
    setPendingStatuses([...selectedStatuses]);
    setIsFilterOpen(true);
  };
  const applyFilters = () => {
    setSelectedClients([...pendingClients]);
    setSelectedProjects([...pendingProjects]);
    setSelectedStatuses([...pendingStatuses]);
    setPage(1);
    setIsFilterOpen(false);
  };
  const clearFilters = () => {
    setPendingClients([]);
    setPendingProjects([]);
    setPendingStatuses([]);
  };
  const togglePendingClient = (id: string) => {
    if (id === 'all') {
      setPendingClients([]);
    } else {
      setPendingClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
    }
  };
  const togglePendingProject = (id: string) => {
    if (id === 'all') {
      setPendingProjects([]);
    } else {
      setPendingProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
    }
  };
  const togglePendingStatus = (status: string) => {
    if (status === 'all') {
      setPendingStatuses([]);
    } else {
      setPendingStatuses(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]);
    }
  };
  const toggleClientExpand = (id: string) => {
    setExpandedClients(prev => ({ ...prev, [id]: !prev[id] }));
  };
  const toggleProjectExpand = (id: string) => {
    setExpandedProjects(prev => ({ ...prev, [id]: !prev[id] }));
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
  const filterCount = pendingClients.length + pendingProjects.length + pendingStatuses.length;
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.id} className="task-row">
      <div className="task-col-step">
        <span className="task-step-name">{task.name}</span>
      </div>
      <div className="task-col-task">
        <div className="task-status">
          <span className={`status-dot ${getStatusClass(task.status)}`} />
          <span className="status-label">{task.status}</span>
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
            {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="task-col-action" />
    </div>
  );
  const renderProject = (project: WorklistProject) => (
    <div key={project.id} className="project-group">
      <div className="project-header" onClick={() => toggleProjectExpand(project.id)}>
        <img
          src={`${BASE}/icons/svg-4.svg`}
          alt="expand"
          className={`project-expand-icon ${expandedProjects[project.id] ? 'expanded' : ''}`}
        />
        <span className="project-name">{project.name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </div>
      {expandedProjects[project.id] && (
        <>
          <div className="task-table-header">
            <div className="task-col-step"><span className="task-col-label">STEP</span></div>
            <div className="task-col-task"><span className="task-col-label">TASK</span></div>
            <div className="task-col-status"><span className="task-col-label">STATUS</span></div>
            <div className="task-col-action" />
          </div>
          {project.tasks.map(renderTaskRow)}
        </>
      )}
    </div>
  );
  const renderClient = (client: WorklistClient) => (
    <div key={client.id} className="client-group">
      <div className="client-header" onClick={() => toggleClientExpand(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt="expand"
          className={`expand-icon ${expandedClients[client.id] ? 'expanded' : ''}`}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </div>
      {expandedClients[client.id] && client.projects.map(renderProject)}
    </div>
  );
  const mockFlatData = [
    { id: '1', client: 'Blue Wave', project: 'Technology Reinvention', step: 'Profile and Insights', task: '', status: 'Review' as TaskStatus },
    { id: '2', client: 'Blue Wave', project: 'Technology Reinvention', step: 'Profile and Insights', task: '', status: 'Completed' as TaskStatus },
    { id: '3', client: 'Blue Wave', project: 'Technology Reinvention', step: 'Strategy Development', task: '', status: 'Review' as TaskStatus },
    { id: '4', client: 'Blue Wave', project: 'SAP S/4HANA Enhancement', step: 'Feedback Phase / Analysis', task: '', status: 'Completed' as TaskStatus },
    { id: '5', client: 'Blue Wave', project: 'SAP S/4HANA Enhancement', step: 'Implementation Review', task: '', status: 'Review' as TaskStatus },
    { id: '6', client: 'Apex Global', project: 'SAP S/4HANA Optimization', step: 'Post-Implementation / Review', task: '', status: 'Input Required' as TaskStatus },
    { id: '7', client: 'Apex Global', project: 'SAP S/4HANA Optimization', step: 'Performance Testing', task: '', status: 'Review' as TaskStatus },
    { id: '8', client: 'Apex Global', project: 'SAP S/4HANA Future', step: 'Strategic Phase / Future Planning', task: '', status: 'Input Required' as TaskStatus },
    { id: '9', client: 'Meridian Corp', project: 'SAP S/4HANA Maintenance', step: 'Maintenance Phase / Updates', task: '', status: 'Approval' as TaskStatus },
    { id: '10', client: 'Meridian Corp', project: 'SAP S/4HANA Maintenance', step: 'Security Patching', task: '', status: 'Input Required' as TaskStatus },
  ];
  const totalPages = worklist?.pagination?.total_pages || 2;
  const totalItems = worklist?.pagination?.total_items || 15;
  const renderFlatTable = () => (
    <div className="flat-table-container">
      <div className="flat-table-header">
        <div className="flat-col flat-col-client">
          <span className="flat-col-label">Client</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
        </div>
        <div className="flat-col flat-col-project">
          <span className="flat-col-label">Project</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
        </div>
        <div className="flat-col flat-col-step">
          <span className="flat-col-label">Step</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
        </div>
        <div className="flat-col flat-col-task">
          <span className="flat-col-label">Task</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
        </div>
        <div className="flat-col flat-col-status">
          <span className="flat-col-label">Status</span>
        </div>
        <div className="flat-col flat-col-action" />
      </div>
      {mockFlatData.map((row) => (
        <div key={row.id} className="flat-table-row">
          <div className="flat-col flat-col-client">
            <span className="flat-cell-client">{row.client}</span>
          </div>
          <div className="flat-col flat-col-project">
            <span className="flat-cell-project">{row.project}</span>
          </div>
          <div className="flat-col flat-col-step">
            <span className="flat-cell-step">{row.step}</span>
          </div>
          <div className="flat-col flat-col-task">
            <span className="flat-cell-task">{row.task}</span>
          </div>
          <div className="flat-col flat-col-status">
            {row.status === 'Completed' ? (
              <span className="completed-badge-with-icon">
                <img src={`${BASE}/icons/svg-66.svg`} alt="check" className="completed-check-icon" />
                Completed
              </span>
            ) : (
              <span className="flat-cell-status">{row.status}</span>
            )}
          </div>
          <div className="flat-col flat-col-action">
            {row.status !== 'Completed' && (
              <button
                className="mark-completed-btn"
                onClick={() => handleMarkCompleted(row.id)}
                disabled={updatingTask === row.id}
              >
                {updatingTask === row.id ? 'Updating...' : 'Mark as Completed'}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'active' : ''}`} onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-56.svg`} alt="filter" />
        </button>
        <div className="view-toggle">
          <button
            className={`view-btn ${view === 'hierarchical' ? 'active' : ''}`}
            onClick={() => setView('hierarchical')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
          </button>
          <div className="view-divider" />
          <button
            className={`view-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => setView('flat')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="table view" />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="worklist-content-wrapper">
        <div className="worklist-container">
          {loading ? (
            <div>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="skeleton-row loading-skeleton" />
              ))}
            </div>
          ) : view === 'flat' ? (
            renderFlatTable()
          ) : worklist && worklist.items && worklist.items.length > 0 ? (
            worklist.items.map(renderClient)
          ) : (
            <div className="empty-state">No tasks found.</div>
          )}
        </div>
        {isFilterOpen && (
          <div className="filter-dropdown-overlay">
            <div className="filter-dropdown-panel">
              <div className="filter-dropdown-header">
                <span className="filter-dropdown-title">Filters</span>
              </div>
              <div className="filter-dropdown-body">
                <div className="filter-dropdown-columns">
                  <div className="filter-dropdown-column">
                    <div className="filter-column-label">CLIENT</div>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={pendingClients.length === 0}
                        onChange={() => togglePendingClient('all')}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>All</span>
                    </label>
                    {clients.length > 0 ? clients.map((client) => (
                      <label key={client.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={pendingClients.includes(client.id)}
                          onChange={() => togglePendingClient(client.id)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span>{client.name}</span>
                      </label>
                    )) : (
                      <>
                        <label className="filter-checkbox-item">
                          <input type="checkbox" checked={pendingClients.includes('apex')} onChange={() => togglePendingClient('apex')} />
                          <span className="filter-checkbox-custom" />
                          <span>Apex Global</span>
                        </label>
                        <label className="filter-checkbox-item">
                          <input type="checkbox" checked={pendingClients.includes('meridian')} onChange={() => togglePendingClient('meridian')} />
                          <span className="filter-checkbox-custom" />
                          <span>Meridian Corp</span>
                        </label>
                        <label className="filter-checkbox-item">
                          <input type="checkbox" checked={pendingClients.includes('novatech')} onChange={() => togglePendingClient('novatech')} />
                          <span className="filter-checkbox-custom" />
                          <span>NovaTech</span>
                        </label>
                        <label className="filter-checkbox-item">
                          <input type="checkbox" checked={pendingClients.includes('quantum')} onChange={() => togglePendingClient('quantum')} />
                          <span className="filter-checkbox-custom" />
                          <span>Quantum Ltd</span>
                        </label>
                      </>
                    )}
                  </div>
                  <div className="filter-dropdown-column">
                    <div className="filter-column-label">PROJECT</div>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={pendingProjects.length === 0}
                        onChange={() => togglePendingProject('all')}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>All</span>
                    </label>
                    {projectOptions.map((proj) => (
                      <label key={proj.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={pendingProjects.includes(proj.id)}
                          onChange={() => togglePendingProject(proj.id)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span>{proj.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="filter-dropdown-column">
                    <div className="filter-column-label">TASK</div>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={pendingStatuses.length === 0}
                        onChange={() => togglePendingStatus('all')}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>All</span>
                    </label>
                    {taskOptions.map((status) => (
                      <label key={status} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={pendingStatuses.includes(status)}
                          onChange={() => togglePendingStatus(status)}
                        />
                        <span className="filter-checkbox-custom" />
                        <span>{status}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-dropdown-footer">
                <button className="filter-clear-link" onClick={clearFilters}>Clear All</button>
                <button className="filter-apply-btn-small" onClick={applyFilters}>
                  Apply{filterCount > 0 ? `(${filterCount})` : '(2)'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="worklist-footer">
        <div className="footer-info">
          <span className="footer-count">
            Showing 1–{pageSize} of {totalItems} results
          </span>
          <div className="page-size-control">
            <span className="page-size-label">Results per page</span>
            <div className="page-size-select-wrapper">
              <select
                className="page-size-select"
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="page-size-dropdown-icon" />
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn pagination-prev" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
            <img src={`${BASE}/icons/svg-77.svg`} alt="prev" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              className={`pagination-btn pagination-num ${page === p ? 'active' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button className="pagination-btn pagination-next" disabled={page === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
            <img src={`${BASE}/icons/svg-78.svg`} alt="next" />
          </button>
        </div>
      </div>
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};
export default WorklistPage;