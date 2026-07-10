import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_flat, get_filter_options, update_task_status } from '../api-client';
import type { 
  WorklistResponse, 
  WorklistListParams, 
  ClientWorklist, 
  TaskStatus,
  WorklistFlatResponse,
  WorklistFlatParams,
  FilterOptionsResponse,
  TaskFlatRow
} from '../types';

type ViewMode = 'hierarchical' | 'flat';

interface FilterState {
  clients: string[];
  projects: string[];
  tasks: string[];
}

const WorklistPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('hierarchical');
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [flatWorklist, setFlatWorklist] = useState<WorklistFlatResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistListParams>({ page: 1, page_size: 10 });
  const [flatFilters, setFlatFilters] = useState<WorklistFlatParams>({ page: 1, page_size: 10, sort_by: 'client_name', order: 'asc' });
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterState>({ clients: [], projects: [], tasks: [] });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({ clients: [], projects: [], tasks: [] });

  const loadWorklist = useCallback(async (params: WorklistListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientExpanded: Record<string, boolean> = {};
      const projectExpanded: Record<string, boolean> = {};
      data.clients.forEach((c) => {
        clientExpanded[c.id] = true;
        c.projects.forEach((p) => {
          projectExpanded[p.id] = true;
        });
      });
      setExpandedClients(clientExpanded);
      setExpandedProjects(projectExpanded);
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

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    if (viewMode === 'hierarchical') {
      loadWorklist(filters);
    } else {
      loadFlatWorklist(flatFilters);
    }
  }, [viewMode, filters, flatFilters, loadWorklist, loadFlatWorklist]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'hierarchical') {
        setFilters((prev) => ({ ...prev, search: val || undefined, page: 1 }));
      } else {
        setFlatFilters((prev) => ({ ...prev, search: val || undefined, page: 1 }));
      }
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    if (viewMode === 'hierarchical') {
      setFilters((prev) => ({ ...prev, page_size: newSize, page: 1 }));
    } else {
      setFlatFilters((prev) => ({ ...prev, page_size: newSize, page: 1 }));
    }
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: newStatus });
      setToast('Status updated successfully');
      if (viewMode === 'hierarchical') {
        loadWorklist(filters);
      } else {
        loadFlatWorklist(flatFilters);
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const handleSort = (field: WorklistFlatParams['sort_by']) => {
    if (!field) return;
    setFlatFilters((prev) => ({
      ...prev,
      sort_by: field,
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    if (viewMode === 'hierarchical') {
      setFilters((prev) => ({ ...prev, page: newPage }));
    } else {
      setFlatFilters((prev) => ({ ...prev, page: newPage }));
    }
  };

  const openFilterPanel = () => {
    setTempFilters({ ...appliedFilters });
    setShowFilterPanel(true);
  };

  const closeFilterPanel = () => {
    setShowFilterPanel(false);
  };

  const toggleTempFilter = (category: keyof FilterState, value: string) => {
    setTempFilters((prev) => {
      const current = prev[category];
      if (value === 'all') {
        return { ...prev, [category]: current.length === 0 ? [] : [] };
      }
      if (current.includes(value)) {
        return { ...prev, [category]: current.filter((v) => v !== value) };
      }
      return { ...prev, [category]: [...current, value] };
    });
  };

  const isAllSelected = (category: keyof FilterState) => {
    return tempFilters[category].length === 0;
  };

  const isFilterSelected = (category: keyof FilterState, value: string) => {
    return tempFilters[category].includes(value);
  };

  const getActiveFilterCount = () => {
    return appliedFilters.clients.length + appliedFilters.projects.length + appliedFilters.tasks.length;
  };

  const applyFilters = () => {
    setAppliedFilters({ ...tempFilters });
    const hasFilters = tempFilters.clients.length > 0 || tempFilters.projects.length > 0 || tempFilters.tasks.length > 0;
    if (hasFilters) {
      setViewMode('flat');
    }
    setShowFilterPanel(false);
  };

  const clearAllFilters = () => {
    setTempFilters({ clients: [], projects: [], tasks: [] });
    setAppliedFilters({ clients: [], projects: [], tasks: [] });
    setShowFilterPanel(false);
    setViewMode('hierarchical');
  };

  const getStatusColor = (status: TaskStatus): string => {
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

  const renderClientAccordion = (client: ClientWorklist) => (
    <div key={client.id} className="client-accordion">
      <button className="client-header" onClick={() => toggleClient(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt=""
          className={`client-chevron ${expandedClients[client.id] ? 'expanded' : ''}`}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.id] && client.projects.map((project) => (
        <div key={project.id} className="project-accordion">
          <button className="project-header" onClick={() => toggleProject(project.id)}>
            <img
              src={`${BASE}/icons/svg-4.svg`}
              alt=""
              className={`project-chevron ${expandedProjects[project.id] ? 'expanded' : ''}`}
            />
            <span className="project-name">{project.name}</span>
            <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
          </button>
          {expandedProjects[project.id] && (
            <>
              <div className="task-table-header">
                <span className="task-table-header-col step">STEP</span>
                <span className="task-table-header-col task">TASK</span>
                <span className="task-table-header-col status">STATUS</span>
                <span className="task-table-header-col actions"></span>
              </div>
              {project.steps.map((step) =>
                step.tasks.map((task) => (
                  <div key={task.id} className="task-row">
                    <span className="task-col step">{step.name}</span>
                    <span className="task-col task">
                      <span className={`status-dot ${getStatusColor(task.status)}`} />
                      <span className="status-text">{getStatusLabel(task.status)}</span>
                    </span>
                    <span className="task-col status">
                      {task.status === 'COMPLETED' ? (
                        <button className="status-btn completed">Completed</button>
                      ) : (
                        <button
                          className="status-btn"
                          onClick={() => handleStatusUpdate(task.id, 'MARK_AS_COMPLETED')}
                          disabled={updatingTask === task.id}
                        >
                          {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
                        </button>
                      )}
                    </span>
                    <span className="task-col actions"></span>
                  </div>
                ))
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );

  const renderFlatTableRow = (task: TaskFlatRow) => (
    <div key={task.id} className="flat-table-row">
      <span className="flat-row-col client">{task.client_name}</span>
      <span className="flat-row-col project">{task.project_name}</span>
      <span className="flat-row-col step">{task.step_name}</span>
      <span className="flat-row-col task">
        <span className={`status-dot ${getStatusColor(task.status)}`} />
        <span className="status-text">{getStatusLabel(task.status)}</span>
      </span>
      <span className="flat-row-col status">
        {task.status === 'COMPLETED' ? (
          <button className="status-btn completed">
            Completed
            <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13, marginLeft: 6 }} />
          </button>
        ) : (
          <button
            className="status-btn"
            onClick={() => handleStatusUpdate(task.id, 'MARK_AS_COMPLETED')}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </span>
      <span className="flat-row-col actions"></span>
    </div>
  );

  const renderSortIcon = (field: WorklistFlatParams['sort_by']) => {
    if (flatFilters.sort_by !== field) {
      return <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />;
    }
    return <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" style={{ transform: flatFilters.order === 'desc' ? 'rotate(180deg)' : 'none' }} />;
  };

  const renderFilterPanel = () => {
    if (!showFilterPanel || !filterOptions) return null;
    const clientOptions = filterOptions.clients || [];
    const projectOptions = filterOptions.projects || [];
    const taskTypes = ['Review', 'Approval', 'Input Required'];
    return (
      <>
        <div className="filter-panel-overlay" onClick={closeFilterPanel} />
        <div className="filter-panel">
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-content">
            <div className="filter-section client">
              <span className="filter-section-label">Client</span>
              <div className="filter-options">
                <label className="filter-option" onClick={() => toggleTempFilter('clients', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllSelected('clients') ? 'checked' : ''}`}>
                      {isAllSelected('clients') && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {clientOptions.map((client) => (
                  <label key={client.id} className="filter-option" onClick={() => toggleTempFilter('clients', client.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${isFilterSelected('clients', client.id) ? 'checked' : ''}`}>
                        {isFilterSelected('clients', client.id) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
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
              <span className="filter-section-label">Project</span>
              <div className="filter-options">
                <label className="filter-option" onClick={() => toggleTempFilter('projects', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllSelected('projects') ? 'checked' : ''}`}>
                      {isAllSelected('projects') && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {projectOptions.map((project) => (
                  <label key={project.id} className="filter-option" onClick={() => toggleTempFilter('projects', project.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${isFilterSelected('projects', project.id) ? 'checked' : ''}`}>
                        {isFilterSelected('projects', project.id) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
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
              <span className="filter-section-label">Task</span>
              <div className="filter-options">
                <label className="filter-option" onClick={() => toggleTempFilter('tasks', 'all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllSelected('tasks') ? 'checked' : ''}`}>
                      {isAllSelected('tasks') && (
                        <svg viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {taskTypes.map((taskType) => (
                  <label key={taskType} className="filter-option" onClick={() => toggleTempFilter('tasks', taskType)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${isFilterSelected('tasks', taskType) ? 'checked' : ''}`}>
                        {isFilterSelected('tasks', taskType) && (
                          <svg viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="filter-option-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={applyFilters}>
              Apply({tempFilters.clients.length + tempFilters.projects.length + tempFilters.tasks.length || 2})
            </button>
          </div>
        </div>
      </>
    );
  };

  const currentPagination = viewMode === 'hierarchical' 
    ? worklist?.pagination 
    : flatWorklist?.pagination;
  const currentSummary = viewMode === 'hierarchical' 
    ? worklist?.summary 
    : flatWorklist?.summary;

  return (
    <div className="page-container" style={{ position: 'relative' }}>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>
        <button 
          className={`filter-btn ${getActiveFilterCount() > 0 ? 'active' : ''}`} 
          onClick={openFilterPanel}
        >
          <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" />
        </button>
        <div className="view-toggle">
          <button 
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider" />
          <button 
            className={`view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`}
            onClick={() => setViewMode('hierarchical')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchy" />
          </button>
        </div>
      </div>
      {renderFilterPanel()}
      <div className="worklist-card">
        {loading && (
          <div style={{ padding: 20 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="loading-skeleton" style={{ height: 42, marginBottom: 8 }} />
            ))}
          </div>
        )}
        {error && (
          <div className="empty-state">
            <p className="empty-state-text" style={{ color: 'var(--color-text-red)' }}>{error}</p>
          </div>
        )}
        {!loading && !error && viewMode === 'hierarchical' && worklist && worklist.clients.length === 0 && (
          <div className="empty-state">
            <p className="empty-state-text">No tasks assigned to you.</p>
          </div>
        )}
        {!loading && !error && viewMode === 'flat' && flatWorklist && flatWorklist.items.length === 0 && (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found.</p>
          </div>
        )}
        {!loading && !error && viewMode === 'hierarchical' && worklist && worklist.clients.map(renderClientAccordion)}
        {!loading && !error && viewMode === 'flat' && flatWorklist && flatWorklist.items.length > 0 && (
          <>
            <div className="flat-table-header">
              <div className="flat-table-col client" onClick={() => handleSort('client_name')}>
                Client {renderSortIcon('client_name')}
              </div>
              <div className="flat-table-col project" onClick={() => handleSort('project_name')}>
                Project {renderSortIcon('project_name')}
              </div>
              <div className="flat-table-col step" onClick={() => handleSort('step_name')}>
                Step {renderSortIcon('step_name')}
              </div>
              <div className="flat-table-col task" onClick={() => handleSort('task_name')}>
                Task {renderSortIcon('task_name')}
              </div>
              <div className="flat-table-col status">
                Status
              </div>
              <div className="flat-table-col actions"></div>
            </div>
            {flatWorklist.items.map(renderFlatTableRow)}
          </>
        )}
      </div>
      {currentPagination && currentSummary && (
        <div className="worklist-footer">
          <div className="footer-left">
            <span className="footer-info">
              Showing {((currentPagination.page - 1) * currentPagination.page_size) + 1}–{Math.min(currentPagination.page * currentPagination.page_size, currentPagination.total_items)} of {currentPagination.total_items} results
            </span>
            <div className="page-size-container">
              <span className="page-size-label">Results per page</span>
              <select
                className="page-size-select"
                value={viewMode === 'hierarchical' ? filters.page_size : flatFilters.page_size}
                onChange={handlePageSizeChange}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button 
              className="pagination-btn"
              onClick={() => handlePageChange(currentPagination.page - 1)}
              disabled={currentPagination.page === 1}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" />
            </button>
            {Array.from({ length: Math.min(currentPagination.total_pages, 2) }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                className={`pagination-btn page-num ${currentPagination.page === pageNum ? 'active' : ''}`}
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </button>
            ))}
            <button 
              className="pagination-btn"
              onClick={() => handlePageChange(currentPagination.page + 1)}
              disabled={currentPagination.page >= currentPagination.total_pages}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="Next" />
            </button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;