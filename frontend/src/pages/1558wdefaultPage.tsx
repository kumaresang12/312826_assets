import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_flat, get_filter_options, update_task_status } from '../api-client';
import type { 
  WorklistResponse, 
  ClientWorklist, 
  ProjectWorklist, 
  TaskStatus, 
  WorklistParams,
  WorklistFlatResponse,
  WorklistFlatParams,
  FilterOptionsResponse,
  TaskFlatRow
} from '../types';

type ViewMode = 'hierarchical' | 'flat';

interface FilterState {
  clients: string[];
  projects: string[];
  statuses: string[];
}

const WorklistPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('hierarchical');
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [flatWorklist, setFlatWorklist] = useState<WorklistFlatResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });
  const [sortBy, setSortBy] = useState<string>('client_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const hasActiveFilters = filters.clients.length > 0 || filters.projects.length > 0 || filters.statuses.length > 0;

  const loadFilterOptions = useCallback(async () => {
    try {
      const data = await get_filter_options();
      setFilterOptions(data);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  const loadWorklist = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientIds = new Set(data.clients.map(c => c.id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      data.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFlatWorklist = useCallback(async (params: WorklistFlatParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist_flat(params);
      setFlatWorklist(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    if (viewMode === 'hierarchical' && !hasActiveFilters) {
      loadWorklist({ page, page_size: pageSize, search: search || undefined });
    } else {
      const params: WorklistFlatParams = {
        page,
        page_size: pageSize,
        search: search || undefined,
        sort_by: sortBy,
        order: sortOrder,
      };
      if (filters.clients.length > 0) {
        params.client_id = filters.clients;
      }
      if (filters.projects.length > 0) {
        params.project_id = filters.projects;
      }
      if (filters.statuses.length > 0) {
        params.status = filters.statuses as TaskStatus[];
      }
      loadFlatWorklist(params);
    }
  }, [page, pageSize, viewMode, hasActiveFilters, filters, sortBy, sortOrder, loadWorklist, loadFlatWorklist]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (searchTimeout) clearTimeout(searchTimeout);
    const timeout = setTimeout(() => {
      setPage(1);
      if (viewMode === 'hierarchical' && !hasActiveFilters) {
        loadWorklist({ page: 1, page_size: pageSize, search: value || undefined });
      } else {
        const params: WorklistFlatParams = {
          page: 1,
          page_size: pageSize,
          search: value || undefined,
          sort_by: sortBy,
          order: sortOrder,
        };
        if (filters.clients.length > 0) params.client_id = filters.clients;
        if (filters.projects.length > 0) params.project_id = filters.projects;
        if (filters.statuses.length > 0) params.status = filters.statuses as TaskStatus[];
        loadFlatWorklist(params);
      }
    }, 300);
    setSearchTimeout(timeout);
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

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: newStatus });
      if (viewMode === 'hierarchical' && !hasActiveFilters) {
        loadWorklist({ page, page_size: pageSize, search: search || undefined });
      } else {
        const params: WorklistFlatParams = {
          page,
          page_size: pageSize,
          search: search || undefined,
          sort_by: sortBy,
          order: sortOrder,
        };
        if (filters.clients.length > 0) params.client_id = filters.clients;
        if (filters.projects.length > 0) params.project_id = filters.projects;
        if (filters.statuses.length > 0) params.status = filters.statuses as TaskStatus[];
        loadFlatWorklist(params);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'REVIEW': return 'review';
      case 'APPROVAL': return 'approval';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'COMPLETED': return 'completed';
      case 'MARK_AS_COMPLETED': return 'review';
      default: return 'review';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'REVIEW': return 'Review';
      case 'APPROVAL': return 'Approval';
      case 'INPUT_REQUIRED': return 'Input Required';
      case 'COMPLETED': return 'Completed';
      case 'MARK_AS_COMPLETED': return 'Mark as Completed';
      default: return status;
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const openFilterPanel = () => {
    setTempFilters({ ...filters });
    setFilterPanelOpen(true);
  };

  const closeFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleTempFilterToggle = (type: 'clients' | 'projects' | 'statuses', value: string) => {
    setTempFilters(prev => {
      const current = prev[type];
      if (value === 'all') {
        return { ...prev, [type]: [] };
      }
      if (current.includes(value)) {
        return { ...prev, [type]: current.filter(v => v !== value) };
      }
      return { ...prev, [type]: [...current, value] };
    });
  };

  const applyFilters = () => {
    setFilters({ ...tempFilters });
    setPage(1);
    setFilterPanelOpen(false);
    if (tempFilters.clients.length > 0 || tempFilters.projects.length > 0 || tempFilters.statuses.length > 0) {
      setViewMode('flat');
    }
  };

  const clearAllFilters = () => {
    setTempFilters({ clients: [], projects: [], statuses: [] });
    setFilters({ clients: [], projects: [], statuses: [] });
    setPage(1);
    setFilterPanelOpen(false);
    setViewMode('hierarchical');
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const renderClient = (client: ClientWorklist) => {
    const isExpanded = expandedClients.has(client.id);
    return (
      <div key={client.id} className="client-accordion">
        <button className="client-header" onClick={() => toggleClient(client.id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt="chevron"
            className={`client-chevron ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="client-name">{client.name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && client.projects.map(project => renderProject(project))}
      </div>
    );
  };

  const renderProject = (project: ProjectWorklist) => {
    const isExpanded = expandedProjects.has(project.id);
    return (
      <div key={project.id} className="project-accordion">
        <button className="project-header" onClick={() => toggleProject(project.id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt="chevron"
            className={`project-chevron ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="project-name">{project.name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <>
            <div className="task-table-header">
              <span className="task-table-header-cell step">STEP</span>
              <span className="task-table-header-cell task">TASK</span>
              <span className="task-table-header-cell status">STATUS</span>
              <span className="task-table-header-cell actions"></span>
            </div>
            {project.steps.map(step =>
              step.tasks.map(task => (
                <div key={task.id} className="task-row">
                  <span className="task-cell step">{step.name}</span>
                  <span className="task-cell task">
                    <span className={`status-dot ${getStatusClass(task.status)}`}></span>
                    <span className="status-text">{getStatusLabel(task.status)}</span>
                  </span>
                  <span className="task-cell status">
                    {task.status === 'COMPLETED' ? (
                      <span className="status-btn completed">Completed</span>
                    ) : (
                      <button
                        className="status-btn"
                        onClick={() => handleStatusUpdate(task.id, 'COMPLETED')}
                        disabled={updatingTask === task.id}
                      >
                        {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
                      </button>
                    )}
                  </span>
                  <span className="task-cell actions"></span>
                </div>
              ))
            )}
          </>
        )}
      </div>
    );
  };

  const renderFlatRow = (task: TaskFlatRow) => (
    <div key={task.id} className="flat-table-row">
      <span className="flat-table-cell client">{task.client_name}</span>
      <span className="flat-table-cell project">{task.project_name}</span>
      <span className="flat-table-cell step">{task.step_name}</span>
      <span className="flat-table-cell task">
        <span className={`status-dot ${getStatusClass(task.status)}`}></span>
        <span className="status-text">{getStatusLabel(task.status)}</span>
      </span>
      <span className="flat-table-cell status">
        {task.status === 'COMPLETED' ? (
          <span className="status-btn completed">Completed</span>
        ) : (
          <button
            className="status-btn"
            onClick={() => handleStatusUpdate(task.id, 'COMPLETED')}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </span>
    </div>
  );

  const renderSortIndicator = (field: string) => {
    if (sortBy === field) {
      return sortOrder === 'asc' ? '↑' : '↓';
    }
    return null;
  };

  const renderFlatTable = () => {
    if (!flatWorklist) return null;
    return (
      <div className="worklist-container">
        <div className="flat-table-header">
          <div className="flat-table-header-cell client" onClick={() => handleSort('client_name')}>
            Client
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
            {renderSortIndicator('client_name')}
          </div>
          <div className="flat-table-header-cell project" onClick={() => handleSort('project_name')}>
            Project
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
            {renderSortIndicator('project_name')}
          </div>
          <div className="flat-table-header-cell step" onClick={() => handleSort('step_name')}>
            Step
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
            {renderSortIndicator('step_name')}
          </div>
          <div className="flat-table-header-cell task" onClick={() => handleSort('task_name')}>
            Task
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" className="sort-icon" />
            {renderSortIndicator('task_name')}
          </div>
          <div className="flat-table-header-cell status">Status</div>
          <div className="flat-table-header-cell actions"></div>
        </div>
        {flatWorklist.items.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          flatWorklist.items.map(task => renderFlatRow(task))
        )}
      </div>
    );
  };

  const renderHierarchicalView = () => {
    if (!worklist) return null;
    return (
      <div className="worklist-container">
        {worklist.clients.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          worklist.clients.map(client => renderClient(client))
        )}
      </div>
    );
  };

  const renderFilterPanel = () => {
    if (!filterPanelOpen || !filterOptions) return null;

    const isClientAllSelected = tempFilters.clients.length === 0;
    const isProjectAllSelected = tempFilters.projects.length === 0;
    const isStatusAllSelected = tempFilters.statuses.length === 0;

    const statusOptions = [
      { value: 'REVIEW', label: 'Review' },
      { value: 'APPROVAL', label: 'Approval' },
      { value: 'INPUT_REQUIRED', label: 'Input Required' },
    ];

    const tempFilterCount = tempFilters.clients.length + tempFilters.projects.length + tempFilters.statuses.length;

    return (
      <div className="filter-panel-overlay" onClick={closeFilterPanel}>
        <div className="filter-panel" onClick={e => e.stopPropagation()}>
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-content">
            <div className="filter-section client">
              <div className="filter-section-label">CLIENT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleTempFilterToggle('clients', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isClientAllSelected ? 'checked' : ''}`}>
                      {isClientAllSelected && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.clients.map(client => (
                  <label key={client.id} className="filter-option" onClick={() => handleTempFilterToggle('clients', client.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilters.clients.includes(client.id) ? 'checked' : ''}`}>
                        {tempFilters.clients.includes(client.id) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section project">
              <div className="filter-section-label">PROJECT</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleTempFilterToggle('projects', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isProjectAllSelected ? 'checked' : ''}`}>
                      {isProjectAllSelected && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions.projects.map(project => (
                  <label key={project.id} className="filter-option" onClick={() => handleTempFilterToggle('projects', project.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilters.projects.includes(project.id) ? 'checked' : ''}`}>
                        {tempFilters.projects.includes(project.id) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="filter-option-label">{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section task">
              <div className="filter-section-label">TASK</div>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleTempFilterToggle('statuses', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isStatusAllSelected ? 'checked' : ''}`}>
                      {isStatusAllSelected && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {statusOptions.map(status => (
                  <label key={status.value} className="filter-option" onClick={() => handleTempFilterToggle('statuses', status.value)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilters.statuses.includes(status.value) ? 'checked' : ''}`}>
                        {tempFilters.statuses.includes(status.value) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="filter-option-label">{status.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="clear-all-btn" onClick={clearAllFilters}>Clear All</button>
            <button className="apply-btn" onClick={applyFilters}>
              Apply{tempFilterCount > 0 ? `(${tempFilterCount})` : ''}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const currentData = (viewMode === 'hierarchical' && !hasActiveFilters) ? worklist : flatWorklist;
  const totalItems = flatWorklist?.pagination?.total_items || worklist?.summary?.total_tasks || 0;
  const totalPages = flatWorklist?.pagination?.total_pages || worklist?.pagination?.total_pages || 1;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${filterPanelOpen || hasActiveFilters ? 'active' : ''}`} onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{width:'18px',height:'18px'}} />
        </button>
        <div className="view-toggle">
          <button 
            className={`view-toggle-btn ${(viewMode === 'flat' || hasActiveFilters) ? 'active' : ''}`}
            onClick={() => { if (!hasActiveFilters) setViewMode('flat'); }}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider"></div>
          <button 
            className={`view-toggle-btn ${(viewMode === 'hierarchical' && !hasActiveFilters) ? 'active' : ''}`}
            onClick={() => { if (!hasActiveFilters) setViewMode('hierarchical'); }}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="hierarchy" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-state">Loading...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && (
        <>
          {(viewMode === 'hierarchical' && !hasActiveFilters) ? renderHierarchicalView() : renderFlatTable()}
          <div className="worklist-footer">
            <div className="footer-left">
              <div className="footer-summary">
                <span className="footer-text">Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalItems)} of {totalItems} results</span>
              </div>
              <div className="footer-page-size">
                <span className="page-size-label">Results per page</span>
                <div className="page-size-select-wrapper">
                  <select
                    className="page-size-select"
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="page-size-icon" />
                </div>
              </div>
            </div>
            <div className="pagination-controls">
              <button 
                className="pagination-btn" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="prev" />
              </button>
              {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  className={`pagination-btn page-num ${page === pageNum ? 'active' : ''}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
              <button 
                className="pagination-btn" 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="next" />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="page-footer">
        <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {renderFilterPanel()}
    </div>
  );
};

export default WorklistPage;