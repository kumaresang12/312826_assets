import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_flat, get_filter_options, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistParams, TaskStatus, ClientWorklist, ProjectWorklist, TaskSummary, WorklistFlatResponse, WorklistFlatParams, FilterOptionsResponse, TaskFlatRow } from '../types';

type ViewMode = 'hierarchical' | 'flat';

const WorklistPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('hierarchical');
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [flatWorklist, setFlatWorklist] = useState<WorklistFlatResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistParams>({ page: 1, page_size: 10 });
  const [flatFilters, setFlatFilters] = useState<WorklistFlatParams>({ page: 1, page_size: 10, sort_by: 'client_name', order: 'asc' });
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);

  const loadWorklist = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientExpanded: Record<string, boolean> = {};
      const projectExpanded: Record<string, boolean> = {};
      data.clients.forEach(c => {
        clientExpanded[c.id] = true;
        c.projects.forEach(p => {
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

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'hierarchical') {
        setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
      } else {
        setFlatFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
      }
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (newSize: number) => {
    if (viewMode === 'hierarchical') {
      setFilters(prev => ({ ...prev, page_size: newSize, page: 1 }));
    } else {
      setFlatFilters(prev => ({ ...prev, page_size: newSize, page: 1 }));
    }
  };

  const handlePageChange = (newPage: number) => {
    if (viewMode === 'hierarchical') {
      setFilters(prev => ({ ...prev, page: newPage }));
    } else {
      setFlatFilters(prev => ({ ...prev, page: newPage }));
    }
  };

  const handleSort = (field: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at') => {
    setFlatFilters(prev => ({
      ...prev,
      sort_by: field,
      order: prev.sort_by === field && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: newStatus });
      setToast('Task status updated');
      if (viewMode === 'hierarchical') {
        await loadWorklist(filters);
      } else {
        await loadFlatWorklist(flatFilters);
      }
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleFilterToggle = () => {
    setFilterPanelOpen(!filterPanelOpen);
  };

  const handleClientFilterChange = (clientId: string) => {
    if (clientId === 'all') {
      setSelectedClients(selectedClients.length === (filterOptions?.clients.length || 0) ? [] : filterOptions?.clients.map(c => c.id) || []);
    } else {
      setSelectedClients(prev =>
        prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
      );
    }
  };

  const handleProjectFilterChange = (projectId: string) => {
    if (projectId === 'all') {
      setSelectedProjects(selectedProjects.length === (filterOptions?.projects.length || 0) ? [] : filterOptions?.projects.map(p => p.id) || []);
    } else {
      setSelectedProjects(prev =>
        prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
      );
    }
  };

  const handleTaskFilterChange = (taskType: string) => {
    if (taskType === 'all') {
      const allTasks = ['REVIEW', 'APPROVAL', 'INPUT_REQUIRED'];
      setSelectedTasks(selectedTasks.length === allTasks.length ? [] : allTasks);
    } else {
      setSelectedTasks(prev =>
        prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
      );
    }
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTasks([]);
    setFilterPanelOpen(false);
    setViewMode('hierarchical');
    setFlatFilters({ page: 1, page_size: 10, sort_by: 'client_name', order: 'asc' });
  };

  const handleApplyFilters = () => {
    const activeFilterCount = (selectedClients.length > 0 ? 1 : 0) + (selectedProjects.length > 0 ? 1 : 0) + (selectedTasks.length > 0 ? 1 : 0);
    if (activeFilterCount > 0) {
      setViewMode('flat');
      setFlatFilters(prev => ({
        ...prev,
        client_id: selectedClients.length === 1 ? selectedClients[0] : undefined,
        project_id: selectedProjects.length === 1 ? selectedProjects[0] : undefined,
        status: selectedTasks.length === 1 ? selectedTasks[0] as TaskStatus : undefined,
        page: 1,
      }));
    }
    setFilterPanelOpen(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (selectedClients.length > 0 && selectedClients.length < (filterOptions?.clients.length || 0)) count++;
    if (selectedProjects.length > 0 && selectedProjects.length < (filterOptions?.projects.length || 0)) count++;
    if (selectedTasks.length > 0 && selectedTasks.length < 3) count++;
    return count;
  };

  const getStatusDotClass = (status: TaskStatus): string => {
    switch (status) {
      case 'REVIEW': return 'review';
      case 'APPROVAL': return 'approval';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'COMPLETED': return 'completed';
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

  const renderTaskRow = (task: TaskSummary, stepName: string) => {
    const isCompleted = task.status === 'COMPLETED';
    return (
      <div key={task.id} className="task-row">
        <div className="task-step">{stepName}</div>
        <div className="task-name-cell">
          <span className={`task-status-dot ${getStatusDotClass(task.status)}`}></span>
          <span className="task-name">{getStatusLabel(task.status)}</span>
        </div>
        <div className="task-status-cell">
          {isCompleted ? (
            <span className="status-pill completed">Completed</span>
          ) : (
            <button
              className="status-pill"
              onClick={() => handleStatusUpdate(task.id, 'COMPLETED')}
              disabled={updatingTask === task.id}
            >
              {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
            </button>
          )}
        </div>
        <div className="task-actions-cell"></div>
      </div>
    );
  };

  const renderProject = (project: ProjectWorklist) => {
    const isExpanded = expandedProjects[project.id];
    return (
      <div key={project.id} className="project-accordion">
        <button className="project-header" onClick={() => toggleProject(project.id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt="Toggle"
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
              step.tasks.map(task => renderTaskRow(task, step.name))
            )}
          </>
        )}
      </div>
    );
  };

  const renderClient = (client: ClientWorklist) => {
    const isExpanded = expandedClients[client.id];
    return (
      <div key={client.id} className="client-accordion">
        <button className="client-header" onClick={() => toggleClient(client.id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt="Toggle"
            className={`client-chevron ${isExpanded ? 'expanded' : ''}`}
          />
          <span className="client-name">{client.name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && client.projects.map(project => renderProject(project))}
      </div>
    );
  };

  const renderFlatTableRow = (task: TaskFlatRow) => {
    const isCompleted = task.status === 'COMPLETED';
    return (
      <div key={task.id} className="flat-table-row">
        <div className="flat-table-cell client">{task.client_name}</div>
        <div className="flat-table-cell project">{task.project_name}</div>
        <div className="flat-table-cell step">{task.step_name}</div>
        <div className="flat-table-cell task">
          <span className={`task-status-dot ${getStatusDotClass(task.status)}`}></span>
          <span className="task-status-label">{getStatusLabel(task.status)}</span>
        </div>
        <div className="flat-table-cell status">
          {isCompleted ? (
            <span className="flat-status-pill completed">
              Completed
              <img src={`${BASE}/icons/svg-66.svg`} alt="Check" className="completed-check-icon" />
            </span>
          ) : (
            <button
              className="flat-status-pill"
              onClick={() => handleStatusUpdate(task.id, 'COMPLETED')}
              disabled={updatingTask === task.id}
            >
              {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderHierarchicalView = () => (
    <>
      {loading && (
        <div className="worklist-container">
          {[1, 2, 3].map(i => (
            <div key={i} style={{ padding: 16 }}>
              <div className="loading-skeleton" style={{ height: 42, marginBottom: 8 }}></div>
              <div className="loading-skeleton" style={{ height: 49, marginBottom: 4 }}></div>
              <div className="loading-skeleton" style={{ height: 49 }}></div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <div className="worklist-container">
          <div className="empty-state">
            <p className="empty-state-text">Error: {error}</p>
          </div>
        </div>
      )}
      {!loading && !error && worklist && worklist.clients.length === 0 && (
        <div className="worklist-container">
          <div className="empty-state">
            <p className="empty-state-text">No tasks assigned to you</p>
          </div>
        </div>
      )}
      {!loading && !error && worklist && worklist.clients.length > 0 && (
        <>
          <div className="worklist-container">
            {worklist.clients.map(client => renderClient(client))}
          </div>
          <div className="worklist-footer">
            <div className="worklist-footer-left">
              <span className="worklist-footer-count">
                {worklist.summary.total_tasks} tasks across {worklist.summary.total_clients} clients
              </span>
              <div className="page-size-selector">
                <span className="page-size-label">Clients per page</span>
                <div className="page-size-select-wrapper">
                  <select
                    className="page-size-select"
                    value={filters.page_size}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                    style={{ paddingRight: 28 }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="page-size-select-icon" />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );

  const renderFlatView = () => {
    const pagination = flatWorklist?.pagination;
    const totalPages = pagination?.total_pages || 1;
    const currentPage = pagination?.page || 1;
    const totalItems = pagination?.total_items || 0;
    const pageSize = pagination?.page_size || 10;
    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    return (
      <>
        {loading && (
          <div className="flat-table-container">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} style={{ padding: 16 }}>
                <div className="loading-skeleton" style={{ height: 53 }}></div>
              </div>
            ))}
          </div>
        )}
        {error && (
          <div className="flat-table-container">
            <div className="empty-state">
              <p className="empty-state-text">Error: {error}</p>
            </div>
          </div>
        )}
        {!loading && !error && flatWorklist && flatWorklist.items.length === 0 && (
          <div className="flat-table-container">
            <div className="empty-state">
              <p className="empty-state-text">No tasks found</p>
            </div>
          </div>
        )}
        {!loading && !error && flatWorklist && flatWorklist.items.length > 0 && (
          <>
            <div className="flat-table-container">
              <div className="flat-table-header">
                <div className="flat-table-header-cell client" onClick={() => handleSort('client_name')}>
                  Client
                  <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" className="sort-icon" />
                </div>
                <div className="flat-table-header-cell project" onClick={() => handleSort('project_name')}>
                  Project
                  <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" className="sort-icon" />
                </div>
                <div className="flat-table-header-cell step" onClick={() => handleSort('step_name')}>
                  Step
                  <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" className="sort-icon" />
                </div>
                <div className="flat-table-header-cell task" onClick={() => handleSort('task_name')}>
                  Task
                  <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" className="sort-icon" />
                </div>
                <div className="flat-table-header-cell status">Status</div>
                <div className="flat-table-header-cell actions"></div>
              </div>
              {flatWorklist.items.map(task => renderFlatTableRow(task))}
            </div>
            <div className="worklist-footer">
              <div className="worklist-footer-left">
                <span className="worklist-footer-count">
                  Showing {startItem}–{endItem} of {totalItems} results
                </span>
                <div className="page-size-selector">
                  <span className="page-size-label">Results per page</span>
                  <div className="page-size-select-wrapper">
                    <select
                      className="page-size-select"
                      value={flatFilters.page_size}
                      onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                      style={{ paddingRight: 28 }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                    <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="page-size-select-icon" />
                  </div>
                </div>
              </div>
              <div className="pagination-container">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" />
                </button>
                {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    className={`pagination-page ${currentPage === page ? 'active' : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                >
                  <img src={`${BASE}/icons/svg-78.svg`} alt="Next" />
                </button>
              </div>
            </div>
          </>
        )}
      </>
    );
  };

  const renderFilterPanel = () => {
    if (!filterPanelOpen) return null;
    const isAllClientsSelected = selectedClients.length === (filterOptions?.clients.length || 0);
    const isAllProjectsSelected = selectedProjects.length === (filterOptions?.projects.length || 0);
    const isAllTasksSelected = selectedTasks.length === 3;
    const activeCount = getActiveFilterCount();

    return (
      <div className="filter-panel-overlay" onClick={() => setFilterPanelOpen(false)}>
        <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-content">
            <div className="filter-section client">
              <span className="filter-section-label">Client</span>
              <div className="filter-options">
                <label className="filter-option" onClick={() => handleClientFilterChange('all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllClientsSelected ? 'checked' : ''}`}>
                      {isAllClientsSelected && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions?.clients.slice(0, 4).map(client => (
                  <label key={client.id} className="filter-option" onClick={() => handleClientFilterChange(client.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${selectedClients.includes(client.id) ? 'checked' : ''}`}>
                        {selectedClients.includes(client.id) && (
                          <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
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
                <label className="filter-option" onClick={() => handleProjectFilterChange('all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllProjectsSelected ? 'checked' : ''}`}>
                      {isAllProjectsSelected && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                {filterOptions?.projects.slice(0, 4).map(project => (
                  <label key={project.id} className="filter-option" onClick={() => handleProjectFilterChange(project.id)}>
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                        {selectedProjects.includes(project.id) && (
                          <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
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
                <label className="filter-option" onClick={() => handleTaskFilterChange('all')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${isAllTasksSelected ? 'checked' : ''}`}>
                      {isAllTasksSelected && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">All</span>
                </label>
                <label className="filter-option" onClick={() => handleTaskFilterChange('REVIEW')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${selectedTasks.includes('REVIEW') ? 'checked' : ''}`}>
                      {selectedTasks.includes('REVIEW') && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">Review</span>
                </label>
                <label className="filter-option" onClick={() => handleTaskFilterChange('APPROVAL')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${selectedTasks.includes('APPROVAL') ? 'checked' : ''}`}>
                      {selectedTasks.includes('APPROVAL') && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">Approval</span>
                </label>
                <label className="filter-option" onClick={() => handleTaskFilterChange('INPUT_REQUIRED')}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${selectedTasks.includes('INPUT_REQUIRED') ? 'checked' : ''}`}>
                      {selectedTasks.includes('INPUT_REQUIRED') && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">Input Required</span>
                </label>
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={handleApplyFilters}>
              Apply{activeCount > 0 ? `(${activeCount})` : ''}
            </button>
          </div>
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
        <div className="search-bar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className={`filter-btn ${filterPanelOpen ? 'active' : ''}`} onClick={handleFilterToggle}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
              onClick={() => setViewMode('flat')}
            >
              <img src={`${BASE}/icons/svg-59.svg`} alt="List view" />
            </button>
            <div className="view-toggle-divider"></div>
            <button
              className={`view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`}
              onClick={() => setViewMode('hierarchical')}
            >
              <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchy view" />
            </button>
          </div>
        </div>
        {viewMode === 'hierarchical' ? renderHierarchicalView() : renderFlatView()}
      </div>
      <div className="page-footer">
        <span className="page-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      <button className="ai-chat-btn">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" />
      </button>
      {toast && <div className="toast">{toast}</div>}
      {renderFilterPanel()}
    </>
  );
};

export default WorklistPage;