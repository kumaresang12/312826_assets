import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_filter_options, mark_task_completed } from '../api-client';
import type { WorklistResponse, WorklistClientGroup, WorklistProjectGroup, WorklistTask, WorklistFlatTask, WorklistParams, TaskStatus, FilterOptionsResponse } from '../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  review: 'Review',
  completed: 'Completed',
  input_required: 'Input Required',
  approval: 'Approval',
};

interface FilterState {
  clients: string[];
  projects: string[];
  statuses: string[];
}

export default function WorklistPage() {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'hierarchical' | 'flat'>('hierarchical');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [filters, setFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });

  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_filter_options();
      setFilterOptions(opts);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadWorklist = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_worklist(params);
      setData(result);
      const clientMap: Record<string, boolean> = {};
      const projectMap: Record<string, boolean> = {};
      result.items.forEach(client => {
        clientMap[client.client_id] = true;
        client.projects.forEach(project => {
          projectMap[project.project_id] = true;
        });
      });
      setExpandedClients(clientMap);
      setExpandedProjects(projectMap);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params: WorklistParams = { view, page, page_size: pageSize };
    if (filters.clients.length > 0) params.client_id = filters.clients;
    if (filters.projects.length > 0) params.project_id = filters.projects;
    if (filters.statuses.length > 0) params.status = filters.statuses;
    loadWorklist(params);
  }, [view, page, pageSize, filters, loadWorklist]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: WorklistParams = { search: search || undefined, view, page: 1, page_size: pageSize };
      if (filters.clients.length > 0) params.client_id = filters.clients;
      if (filters.projects.length > 0) params.project_id = filters.projects;
      if (filters.statuses.length > 0) params.status = filters.statuses;
      loadWorklist(params);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await mark_task_completed(taskId);
      setToast('Task marked as completed');
      const params: WorklistParams = { search: search || undefined, view, page, page_size: pageSize };
      if (filters.clients.length > 0) params.client_id = filters.clients;
      if (filters.projects.length > 0) params.project_id = filters.projects;
      if (filters.statuses.length > 0) params.status = filters.statuses;
      loadWorklist(params);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleViewChange = (newView: 'hierarchical' | 'flat') => {
    setView(newView);
    setPage(1);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const openFilterDrawer = () => {
    setTempFilters({ ...filters });
    setFilterDrawerOpen(true);
  };

  const closeFilterDrawer = () => {
    setFilterDrawerOpen(false);
  };

  const handleTempFilterToggle = (type: keyof FilterState, value: string) => {
    setTempFilters(prev => {
      const current = prev[type];
      if (current.includes(value)) {
        return { ...prev, [type]: current.filter(v => v !== value) };
      } else {
        return { ...prev, [type]: [...current, value] };
      }
    });
  };

  const handleTempFilterAllToggle = (type: keyof FilterState, allValues: string[]) => {
    setTempFilters(prev => {
      if (prev[type].length === allValues.length) {
        return { ...prev, [type]: [] };
      } else {
        return { ...prev, [type]: [...allValues] };
      }
    });
  };

  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setPage(1);
    setFilterDrawerOpen(false);
  };

  const clearAllFilters = () => {
    setTempFilters({ clients: [], projects: [], statuses: [] });
  };

  const getActiveFilterCount = () => {
    return tempFilters.clients.length + tempFilters.projects.length + tempFilters.statuses.length;
  };

  const renderTaskRow = (task: WorklistTask) => (
    <div key={task.task_id} className="task-row">
      <div className="task-step">{task.step_name}</div>
      <div className="task-name-cell">
        <span className={`status-dot ${task.status}`} />
        <span className="task-status-text">{STATUS_LABELS[task.status]}</span>
      </div>
      <div className="task-status-cell">
        {task.status === 'completed' ? (
          <span className="completed-badge">Completed</span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.task_id)}
            disabled={!task.can_complete || completingTask === task.task_id}
          >
            {completingTask === task.task_id ? 'Completing…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="task-action-cell" />
    </div>
  );

  const renderProject = (project: WorklistProjectGroup) => (
    <div key={project.project_id} className="project-group">
      <button className="project-header" onClick={() => toggleProject(project.project_id)}>
        <img
          src={`${BASE}/icons/svg-4.svg`}
          alt="chevron"
          className={`project-chevron ${!expandedProjects[project.project_id] ? 'collapsed' : ''}`}
        />
        <span className="project-name">{project.project_name}</span>
        <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
      </button>
      {expandedProjects[project.project_id] && (
        <>
          <div className="task-table-header">
            <div className="task-table-header-cell step">STEP</div>
            <div className="task-table-header-cell task">TASK</div>
            <div className="task-table-header-cell status">STATUS</div>
            <div className="task-table-header-cell action" />
          </div>
          {project.tasks.map(task => renderTaskRow(task))}
        </>
      )}
    </div>
  );

  const renderClient = (client: WorklistClientGroup) => (
    <div key={client.client_id} className="client-group">
      <button className="client-header" onClick={() => toggleClient(client.client_id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt="chevron"
          className={`client-chevron ${!expandedClients[client.client_id] ? 'collapsed' : ''}`}
        />
        <span className="client-name">{client.client_name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.client_id] && client.projects.map(project => renderProject(project))}
    </div>
  );

  const renderFlatTableRow = (task: WorklistFlatTask) => (
    <div key={task.task_id} className="flat-table-row">
      <div className="flat-table-cell client-col">{task.client_name}</div>
      <div className="flat-table-cell project-col">{task.project_name}</div>
      <div className="flat-table-cell step-col">{task.step_name}</div>
      <div className="flat-table-cell task-col">
        <span className={`status-dot ${task.status}`} />
        <span className="task-status-text">{STATUS_LABELS[task.status]}</span>
      </div>
      <div className="flat-table-cell status-col">
        {task.status === 'completed' ? (
          <span className="completed-badge">
            Completed
            <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 13, height: 13, marginLeft: 6 }} />
          </span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.task_id)}
            disabled={!task.can_complete || completingTask === task.task_id}
          >
            {completingTask === task.task_id ? 'Completing…' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="flat-table-cell action-col" />
    </div>
  );

  const renderFlatTable = () => {
    const flatItems = data?.flat_items || [];
    return (
      <div className="worklist-container">
        <div className="flat-table-header">
          <div className="flat-table-header-cell client-col">
            <span>Client</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12, marginLeft: 6 }} />
          </div>
          <div className="flat-table-header-cell project-col">
            <span>Project</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12, marginLeft: 6 }} />
          </div>
          <div className="flat-table-header-cell step-col">
            <span>Step</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12, marginLeft: 6 }} />
          </div>
          <div className="flat-table-header-cell task-col">
            <span>Task</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12, marginLeft: 6 }} />
          </div>
          <div className="flat-table-header-cell status-col">Status</div>
          <div className="flat-table-header-cell action-col" />
        </div>
        {flatItems.length === 0 ? (
          <div className="empty-state">No tasks found</div>
        ) : (
          flatItems.map(task => renderFlatTableRow(task))
        )}
      </div>
    );
  };

  const renderFilterDrawer = () => {
    if (!filterDrawerOpen) return null;
    const clientOptions = filterOptions?.clients || [];
    const projectOptions = filterOptions?.projects || [];
    const statusOptions = filterOptions?.statuses || [];
    const allClientValues = clientOptions.map(c => c.value);
    const allProjectValues = projectOptions.map(p => p.value);
    const allStatusValues = statusOptions.map(s => s.value);
    const activeCount = getActiveFilterCount();

    return (
      <div className="filter-drawer-overlay" onClick={closeFilterDrawer}>
        <div className="filter-drawer" onClick={e => e.stopPropagation()}>
          <div className="filter-drawer-header">
            <span className="filter-drawer-title">Filters</span>
          </div>
          <div className="filter-drawer-divider" />
          <div className="filter-drawer-content">
            <div className="filter-section">
              <div className="filter-section-label">CLIENT</div>
              <div className="filter-options">
                <label className="filter-option">
                  <div className={`filter-checkbox ${tempFilters.clients.length === allClientValues.length ? 'checked' : ''}`} onClick={() => handleTempFilterAllToggle('clients', allClientValues)}>
                    {tempFilters.clients.length === allClientValues.length && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                  </div>
                  <span className="filter-option-text">All</span>
                </label>
                {clientOptions.map(opt => (
                  <label key={opt.value} className="filter-option">
                    <div className={`filter-checkbox ${tempFilters.clients.includes(opt.value) ? 'checked' : ''}`} onClick={() => handleTempFilterToggle('clients', opt.value)}>
                      {tempFilters.clients.includes(opt.value) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span className="filter-option-text">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section-divider" />
            <div className="filter-section">
              <div className="filter-section-label">PROJECT</div>
              <div className="filter-options">
                <label className="filter-option">
                  <div className={`filter-checkbox ${tempFilters.projects.length === allProjectValues.length ? 'checked' : ''}`} onClick={() => handleTempFilterAllToggle('projects', allProjectValues)}>
                    {tempFilters.projects.length === allProjectValues.length && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                  </div>
                  <span className="filter-option-text">All</span>
                </label>
                {projectOptions.map(opt => (
                  <label key={opt.value} className="filter-option">
                    <div className={`filter-checkbox ${tempFilters.projects.includes(opt.value) ? 'checked' : ''}`} onClick={() => handleTempFilterToggle('projects', opt.value)}>
                      {tempFilters.projects.includes(opt.value) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span className="filter-option-text">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section-divider" />
            <div className="filter-section">
              <div className="filter-section-label">TASK</div>
              <div className="filter-options">
                <label className="filter-option">
                  <div className={`filter-checkbox ${tempFilters.statuses.length === allStatusValues.length ? 'checked' : ''}`} onClick={() => handleTempFilterAllToggle('statuses', allStatusValues)}>
                    {tempFilters.statuses.length === allStatusValues.length && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                  </div>
                  <span className="filter-option-text">All</span>
                </label>
                {statusOptions.map(opt => (
                  <label key={opt.value} className="filter-option">
                    <div className={`filter-checkbox ${tempFilters.statuses.includes(opt.value) ? 'checked' : ''}`} onClick={() => handleTempFilterToggle('statuses', opt.value)}>
                      {tempFilters.statuses.includes(opt.value) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span className="filter-option-text">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-drawer-divider" />
          <div className="filter-drawer-footer">
            <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={applyFilters}>Apply({activeCount})</button>
          </div>
        </div>
      </div>
    );
  };

  const renderPagination = () => {
    if (!data) return null;
    const { pagination } = data;
    const totalPages = pagination.total_pages;
    const currentPage = pagination.page;
    return (
      <div className="pagination-footer">
        <div className="pagination-left">
          <span className="pagination-info">
            Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, pagination.total_items)} of {pagination.total_items} results
          </span>
          <div className="pagination-controls">
            <span className="pagination-label">Results per page</span>
            <select
              className="pagination-select"
              value={pageSize}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-right">
          <button
            className="pagination-nav-btn"
            disabled={currentPage === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`pagination-page-btn ${currentPage === p ? 'active' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="pagination-nav-btn"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="toolbar">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={openFilterDrawer}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${view === 'hierarchical' ? 'active' : ''}`}
              onClick={() => handleViewChange('hierarchical')}
            >
              <img src={`${BASE}/icons/svg-59.svg`} alt="hierarchical view" />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
              onClick={() => handleViewChange('flat')}
            >
              <img src={`${BASE}/icons/svg-60.svg`} alt="flat view" />
            </button>
          </div>
        </div>
        {loading && (
          <div className="worklist-container">
            <div className="loading-container">
              <span className="loading-text">Loading worklist...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="worklist-container">
            <div className="error-container">
              <span className="error-text">{error}</span>
            </div>
          </div>
        )}
        {!loading && !error && data && (
          <>
            {view === 'hierarchical' ? (
              <div className="worklist-container">
                {data.items.length === 0 ? (
                  <div className="empty-state">No tasks found</div>
                ) : (
                  data.items.map(client => renderClient(client))
                )}
              </div>
            ) : (
              renderFlatTable()
            )}
            {renderPagination()}
          </>
        )}
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      <button className="fab-button">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ width: 28, height: 28, filter: 'brightness(0) invert(1)' }} />
      </button>
      {toast && <div className="toast">{toast}</div>}
      {renderFilterDrawer()}
    </>
  );
}