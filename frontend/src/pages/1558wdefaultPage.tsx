import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_flat, get_clients, get_projects, mark_task_completed } from '../api-client';
import type { WorklistResponse, WorklistParams, ClientWorklistItem, ProjectWorklistItem, TaskWorklistItem, TaskStatus, WorklistFlatResponse, WorklistFlatParams, TaskFlatItem, ClientResponse, ProjectResponse } from '../types';

export default function WorklistPage() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [flatWorklist, setFlatWorklist] = useState<WorklistFlatResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'hierarchical' | 'flat'>('hierarchical');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedStatuses, setTempSelectedStatuses] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status'>('client_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const statusOptions = ['Review', 'Approval', 'Input Required'];

  const loadFilterOptions = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        get_clients(),
        get_projects()
      ]);
      setClients(clientsRes.clients);
      setProjects(projectsRes.projects);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadWorklist = useCallback(async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist({ ...params, view: 'hierarchical', page_size: pageSize });
      setWorklist(data);
      const clientsExpanded: Record<string, boolean> = {};
      const projectsExpanded: Record<string, boolean> = {};
      data.clients.forEach((client) => {
        clientsExpanded[client.id] = true;
        client.projects.forEach((project) => {
          projectsExpanded[project.id] = true;
        });
      });
      setExpandedClients(clientsExpanded);
      setExpandedProjects(projectsExpanded);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  const loadFlatWorklist = useCallback(async (params: WorklistFlatParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist_flat({
        ...params,
        page: currentPage,
        page_size: pageSize,
        sort_by: sortBy,
        order: sortOrder,
        client_id: selectedClients.length === 1 ? selectedClients[0] : undefined,
        project_id: selectedProjects.length === 1 ? selectedProjects[0] : undefined,
        status: selectedStatuses.length === 1 ? selectedStatuses[0] : undefined,
      });
      setFlatWorklist(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize, currentPage, sortBy, sortOrder, selectedClients, selectedProjects, selectedStatuses]);

  useEffect(() => {
    if (viewMode === 'hierarchical') {
      loadWorklist({ search: search || undefined });
    } else {
      loadFlatWorklist({ search: search || undefined });
    }
  }, [viewMode, loadWorklist, loadFlatWorklist, search]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setSearch(value);
      setCurrentPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await mark_task_completed(taskId);
      if (viewMode === 'hierarchical') {
        setWorklist((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            clients: prev.clients.map((client) => ({
              ...client,
              projects: client.projects.map((project) => ({
                ...project,
                tasks: project.tasks.map((task) =>
                  task.id === taskId ? { ...task, status: 'Completed' as TaskStatus, can_complete: false } : task
                ),
              })),
            })),
          };
        });
      } else {
        setFlatWorklist((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            tasks: prev.tasks.map((task) =>
              task.id === taskId ? { ...task, status: 'Completed' as TaskStatus, can_complete: false } : task
            ),
          };
        });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleSort = (field: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const openFilterPanel = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedStatuses([...selectedStatuses]);
    setFilterPanelOpen(true);
  };

  const closeFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleClientToggle = (clientId: string) => {
    if (clientId === 'all') {
      setTempSelectedClients([]);
    } else {
      setTempSelectedClients((prev) =>
        prev.includes(clientId) ? prev.filter((id) => id !== clientId) : [...prev, clientId]
      );
    }
  };

  const handleProjectToggle = (projectId: string) => {
    if (projectId === 'all') {
      setTempSelectedProjects([]);
    } else {
      setTempSelectedProjects((prev) =>
        prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
      );
    }
  };

  const handleStatusToggle = (status: string) => {
    if (status === 'all') {
      setTempSelectedStatuses([]);
    } else {
      setTempSelectedStatuses((prev) =>
        prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
      );
    }
  };

  const handleClearFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedStatuses([]);
  };

  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedStatuses([...tempSelectedStatuses]);
    setCurrentPage(1);
    setFilterPanelOpen(false);
  };

  const getActiveFilterCount = () => {
    return tempSelectedClients.length + tempSelectedProjects.length + tempSelectedStatuses.length;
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

  const renderTaskRow = (task: TaskWorklistItem) => (
    <div className="task-row" key={task.id}>
      <div className="task-step">{task.step_name}</div>
      <div className="task-status">
        <span className={`status-dot ${getStatusClass(task.status)}`}></span>
        <span className="status-text">{task.status}</span>
      </div>
      <div className="task-actions">
        {task.status === 'Completed' ? (
          <span className="completed-badge">
            Completed
            <img src={`${BASE}/icons/svg-66.svg`} alt="" />
          </span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={!task.can_complete || completingTask === task.id}
          >
            {completingTask === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
    </div>
  );

  const renderProject = (project: ProjectWorklistItem) => (
    <div className="project-accordion" key={project.id}>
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
            <span className="task-table-header-cell step">STEP</span>
            <span className="task-table-header-cell task">TASK</span>
            <span className="task-table-header-cell status">STATUS</span>
            <span className="task-table-header-cell actions"></span>
          </div>
          {project.tasks.map(renderTaskRow)}
        </>
      )}
    </div>
  );

  const renderClient = (client: ClientWorklistItem) => (
    <div className="client-accordion" key={client.id}>
      <button className="client-header" onClick={() => toggleClient(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt=""
          className={`client-chevron ${!expandedClients[client.id] ? 'collapsed' : ''}`}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.id] && client.projects.map(renderProject)}
    </div>
  );

  const renderFlatTableRow = (task: TaskFlatItem) => (
    <div className="flat-table-row" key={task.id}>
      <div className="flat-table-cell client">{task.client_name}</div>
      <div className="flat-table-cell project">{task.project_name}</div>
      <div className="flat-table-cell step">{task.step_name}</div>
      <div className="flat-table-cell task">
        <span className={`status-dot ${getStatusClass(task.status)}`}></span>
        <span className="status-text">{task.status}</span>
      </div>
      <div className="flat-table-cell status">
        {task.status === 'Completed' ? (
          <span className="completed-badge">
            Completed
            <img src={`${BASE}/icons/svg-66.svg`} alt="" />
          </span>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={!task.can_complete || completingTask === task.id}
          >
            {completingTask === task.id ? 'Updating…' : 'Mark as Completed'}
          </button>
        )}
      </div>
    </div>
  );

  const renderFlatTableView = () => (
    <div className="worklist-container">
      <div className="flat-table-header">
        <div className="flat-table-header-cell client" onClick={() => handleSort('client_name')}>
          Client
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell project" onClick={() => handleSort('project_name')}>
          Project
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell step" onClick={() => handleSort('step_name')}>
          Step
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell task" onClick={() => handleSort('task_name')}>
          Task
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell status">
          Status
        </div>
      </div>
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && flatWorklist && flatWorklist.tasks.length === 0 && (
        <div className="empty-state">No tasks assigned to you</div>
      )}
      {!loading && !error && flatWorklist && flatWorklist.tasks.map(renderFlatTableRow)}
    </div>
  );

  const renderHierarchicalView = () => (
    <div className="worklist-container">
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && worklist && worklist.clients.length === 0 && (
        <div className="empty-state">No tasks assigned to you</div>
      )}
      {!loading && !error && worklist && worklist.clients.map(renderClient)}
    </div>
  );

  const renderFilterPanel = () => (
    <div className="filter-panel-overlay">
      <div className="filter-panel-backdrop" onClick={closeFilterPanel}></div>
      <div className="filter-panel">
        <div className="filter-panel-header">
          <div className="filter-panel-title">Filters</div>
        </div>
        <div className="filter-panel-body">
          <div className="filter-column">
            <div className="filter-column-label">CLIENT</div>
            <div className="filter-options">
              <label className="filter-option" onClick={() => handleClientToggle('all')}>
                <div className="filter-checkbox">
                  <div className={`filter-checkbox-inner ${tempSelectedClients.length === 0 ? 'checked' : ''}`}>
                    {tempSelectedClients.length === 0 && (
                      <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {clients.map((client) => (
                <label key={client.id} className="filter-option" onClick={() => handleClientToggle(client.id)}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempSelectedClients.includes(client.id) ? 'checked' : ''}`}>
                      {tempSelectedClients.includes(client.id) && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-column">
            <div className="filter-column-label">PROJECT</div>
            <div className="filter-options">
              <label className="filter-option" onClick={() => handleProjectToggle('all')}>
                <div className="filter-checkbox">
                  <div className={`filter-checkbox-inner ${tempSelectedProjects.length === 0 ? 'checked' : ''}`}>
                    {tempSelectedProjects.length === 0 && (
                      <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {projects.map((project) => (
                <label key={project.id} className="filter-option" onClick={() => handleProjectToggle(project.id)}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempSelectedProjects.includes(project.id) ? 'checked' : ''}`}>
                      {tempSelectedProjects.includes(project.id) && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">{project.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-column">
            <div className="filter-column-label">TASK</div>
            <div className="filter-options">
              <label className="filter-option" onClick={() => handleStatusToggle('all')}>
                <div className="filter-checkbox">
                  <div className={`filter-checkbox-inner ${tempSelectedStatuses.length === 0 ? 'checked' : ''}`}>
                    {tempSelectedStatuses.length === 0 && (
                      <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {statusOptions.map((status) => (
                <label key={status} className="filter-option" onClick={() => handleStatusToggle(status)}>
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempSelectedStatuses.includes(status) ? 'checked' : ''}`}>
                      {tempSelectedStatuses.includes(status) && (
                        <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="filter-option-label">{status}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
          <button className="filter-apply-btn" onClick={handleApplyFilters}>
            Apply{getActiveFilterCount() > 0 ? `(${getActiveFilterCount()})` : ''}
          </button>
        </div>
      </div>
    </div>
  );

  const pagination = viewMode === 'flat' ? flatWorklist?.pagination : worklist?.pagination;
  const totalTasks = viewMode === 'flat' ? flatWorklist?.total_tasks : worklist?.total_tasks;
  const totalClients = viewMode === 'flat' ? flatWorklist?.total_clients : worklist?.total_clients;

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrap">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" />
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
            <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchical view" />
          </button>
        </div>
      </div>
      {viewMode === 'hierarchical' ? renderHierarchicalView() : renderFlatTableView()}
      {pagination && (
        <div className="worklist-footer">
          <div className="worklist-footer-left">
            <span className="worklist-summary">
              Showing {((pagination.page - 1) * pagination.page_size) + 1}–{Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} results
            </span>
            <div className="page-size-selector">
              <span className="page-size-label">Results per page</span>
              <select
                className="page-size-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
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
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" />
            </button>
            {Array.from({ length: Math.min(pagination.total_pages, 2) }, (_, i) => i + 1).map((page) => (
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
              disabled={currentPage >= pagination.total_pages}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="Next" />
            </button>
          </div>
        </div>
      )}
      {filterPanelOpen && renderFilterPanel()}
    </div>
  );
}