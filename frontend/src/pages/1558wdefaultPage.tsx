import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_clients, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistParams, WorklistClient, WorklistProject, WorklistTask, WorklistFlatTask, TaskStatus, ClientResponse } from '../types';

type ViewMode = 'hierarchical' | 'flat';

interface FilterState {
  clientIds: string[];
  projectIds: string[];
  statuses: TaskStatus[];
}

const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistParams>({ page: 1, page_size: 10, view: 'hierarchical' });
  const [searchInput, setSearchInput] = useState('');
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('hierarchical');
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterState, setFilterState] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    statuses: []
  });
  const [tempFilterState, setTempFilterState] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    statuses: []
  });

  const availableProjects = [
    { id: 'tech-reinvention', name: 'Technology Reinvention' },
    { id: 'sap-enhancement', name: 'SAP S/4HANA Enhancement' },
    { id: 'sap-optimization', name: 'SAP S/4HANA Optimization' },
    { id: 'sap-future', name: 'SAP S/4HANA Future' },
    { id: 'sap-maintenance', name: 'SAP S/4HANA Maintenance' }
  ];

  const availableStatuses: TaskStatus[] = ['REVIEW', 'APPROVAL', 'INPUT_REQUIRED'];

  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients({ page_size: 50 });
      setClients(data.data);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const loadWorklist = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientIds: Record<string, boolean> = {};
      const projectIds: Record<string, boolean> = {};
      data.data.clients.forEach(c => {
        clientIds[c.id] = true;
        c.projects.forEach(p => {
          projectIds[p.id] = true;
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
    loadWorklist(filters);
  }, [filters, loadWorklist]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handlePageSizeChange = (size: number) => {
    setFilters(prev => ({ ...prev, page_size: size, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleMarkComplete = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'COMPLETED' });
      loadWorklist(filters);
    } catch (e) {
      console.error('Failed to update task:', e);
    } finally {
      setUpdatingTask(null);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    setFilters(prev => ({ ...prev, view: mode }));
  };

  const openFilterPanel = () => {
    setTempFilterState({ ...filterState });
    setFilterPanelOpen(true);
  };

  const closeFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleClientFilterToggle = (clientId: string) => {
    setTempFilterState(prev => {
      if (clientId === 'all') {
        return { ...prev, clientIds: [] };
      }
      const newClientIds = prev.clientIds.includes(clientId)
        ? prev.clientIds.filter(id => id !== clientId)
        : [...prev.clientIds, clientId];
      return { ...prev, clientIds: newClientIds };
    });
  };

  const handleProjectFilterToggle = (projectId: string) => {
    setTempFilterState(prev => {
      if (projectId === 'all') {
        return { ...prev, projectIds: [] };
      }
      const newProjectIds = prev.projectIds.includes(projectId)
        ? prev.projectIds.filter(id => id !== projectId)
        : [...prev.projectIds, projectId];
      return { ...prev, projectIds: newProjectIds };
    });
  };

  const handleStatusFilterToggle = (status: TaskStatus | 'all') => {
    setTempFilterState(prev => {
      if (status === 'all') {
        return { ...prev, statuses: [] };
      }
      const newStatuses = prev.statuses.includes(status)
        ? prev.statuses.filter(s => s !== status)
        : [...prev.statuses, status];
      return { ...prev, statuses: newStatuses };
    });
  };

  const handleClearAll = () => {
    setTempFilterState({ clientIds: [], projectIds: [], statuses: [] });
  };

  const handleApplyFilters = () => {
    setFilterState({ ...tempFilterState });
    const hasFilters = tempFilterState.clientIds.length > 0 || 
                       tempFilterState.projectIds.length > 0 || 
                       tempFilterState.statuses.length > 0;
    if (hasFilters) {
      setViewMode('flat');
      setFilters(prev => ({
        ...prev,
        view: 'flat',
        client_id: tempFilterState.clientIds.length > 0 ? tempFilterState.clientIds : undefined,
        status: tempFilterState.statuses.length > 0 ? tempFilterState.statuses : undefined,
        page: 1
      }));
    }
    setFilterPanelOpen(false);
  };

  const getActiveFilterCount = () => {
    return tempFilterState.clientIds.length + tempFilterState.projectIds.length + tempFilterState.statuses.length;
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'REVIEW': return 'review';
      case 'COMPLETED': return 'completed';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'APPROVAL': return 'approval';
      default: return '';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'REVIEW': return 'Review';
      case 'COMPLETED': return 'Completed';
      case 'INPUT_REQUIRED': return 'Input Required';
      case 'APPROVAL': return 'Approval';
      default: return status;
    }
  };

  const renderTask = (task: WorklistTask) => (
    <div key={task.id} className="task-row">
      <div className="task-step">{task.step_name}</div>
      <div className="task-status">
        <span className={`status-dot ${getStatusClass(task.status)}`} />
        <span className="status-text">{getStatusLabel(task.status)}</span>
      </div>
      <div className="task-action">
        {task.status === 'COMPLETED' ? (
          <button className="completed-btn">
            <span>Completed</span>
            <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13 }} />
          </button>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="task-extra" />
    </div>
  );

  const renderProject = (project: WorklistProject) => (
    <div key={project.id} className="project-accordion">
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
        <div className="project-content">
          <div className="task-table-header">
            <span className="task-table-header-cell step">STEP</span>
            <span className="task-table-header-cell task">TASK</span>
            <span className="task-table-header-cell status">STATUS</span>
            <span className="task-table-header-cell action" />
          </div>
          {project.tasks.map(renderTask)}
        </div>
      )}
    </div>
  );

  const renderClient = (client: WorklistClient) => (
    <div key={client.id} className="client-accordion">
      <button className="client-header" onClick={() => toggleClient(client.id)}>
        <img
          src={`${BASE}/icons/svg-3.svg`}
          alt=""
          className={`client-chevron ${!expandedClients[client.id] ? 'collapsed' : ''}`}
        />
        <span className="client-name">{client.name}</span>
        <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
      </button>
      {expandedClients[client.id] && (
        <div className="client-content">
          {client.projects.map(renderProject)}
        </div>
      )}
    </div>
  );

  const renderFlatTableRow = (task: WorklistFlatTask) => (
    <div key={task.id} className="flat-table-row">
      <div className="flat-table-cell client">{task.client_name}</div>
      <div className="flat-table-cell project">{task.project_name}</div>
      <div className="flat-table-cell step">{task.step_name}</div>
      <div className="flat-table-cell task">
        <span className={`status-dot ${getStatusClass(task.status)}`} />
        <span className="status-text">{getStatusLabel(task.status)}</span>
      </div>
      <div className="flat-table-cell status">
        {task.status === 'COMPLETED' ? (
          <button className="completed-btn">
            <span>Completed</span>
            <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13 }} />
          </button>
        ) : (
          <button
            className="mark-complete-btn"
            onClick={() => handleMarkComplete(task.id)}
            disabled={updatingTask === task.id}
          >
            {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
          </button>
        )}
      </div>
      <div className="flat-table-cell action" />
    </div>
  );

  const renderHierarchicalView = () => (
    <>
      {worklist && worklist.data.clients.map(renderClient)}
    </>
  );

  const renderFlatTableView = () => (
    <>
      <div className="flat-table-header">
        <div className="flat-table-header-cell client">
          <span>Client</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell project">
          <span>Project</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell step">
          <span>Step</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell task">
          <span>Task</span>
          <img src={`${BASE}/icons/svg-61.svg`} alt="" className="sort-icon" />
        </div>
        <div className="flat-table-header-cell status">
          <span>Status</span>
        </div>
        <div className="flat-table-header-cell action" />
      </div>
      {worklist && worklist.data.flat_tasks && worklist.data.flat_tasks.map(renderFlatTableRow)}
    </>
  );

  const renderFilterPanel = () => {
    if (!filterPanelOpen) return null;

    const displayClients = clients.length > 0 ? clients : [
      { id: 'apex-global', name: 'Apex Global' },
      { id: 'meridian-corp', name: 'Meridian Corp' },
      { id: 'novatech', name: 'NovaTech' },
      { id: 'quantum-ltd', name: 'Quantum Ltd' }
    ];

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
                <label className="filter-checkbox-label">
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempFilterState.clientIds.length === 0 ? 'checked' : ''}`}>
                      {tempFilterState.clientIds.length === 0 && (
                        <img src={`${BASE}/icons/material.svg`} alt="" />
                      )}
                    </div>
                  </div>
                  <span className="filter-checkbox-text" onClick={() => handleClientFilterToggle('all')}>All</span>
                </label>
                {displayClients.map(client => (
                  <label key={client.id} className="filter-checkbox-label">
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilterState.clientIds.includes(client.id) ? 'checked' : ''}`}>
                        {tempFilterState.clientIds.includes(client.id) && (
                          <img src={`${BASE}/icons/material.svg`} alt="" />
                        )}
                      </div>
                    </div>
                    <span className="filter-checkbox-text" onClick={() => handleClientFilterToggle(client.id)}>{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section project">
              <span className="filter-section-label">Project</span>
              <div className="filter-options">
                <label className="filter-checkbox-label">
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempFilterState.projectIds.length === 0 ? 'checked' : ''}`}>
                      {tempFilterState.projectIds.length === 0 && (
                        <img src={`${BASE}/icons/material.svg`} alt="" />
                      )}
                    </div>
                  </div>
                  <span className="filter-checkbox-text" onClick={() => handleProjectFilterToggle('all')}>All</span>
                </label>
                {availableProjects.map(project => (
                  <label key={project.id} className="filter-checkbox-label">
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilterState.projectIds.includes(project.id) ? 'checked' : ''}`}>
                        {tempFilterState.projectIds.includes(project.id) && (
                          <img src={`${BASE}/icons/material.svg`} alt="" />
                        )}
                      </div>
                    </div>
                    <span className="filter-checkbox-text" onClick={() => handleProjectFilterToggle(project.id)}>{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section task">
              <span className="filter-section-label">Task</span>
              <div className="filter-options">
                <label className="filter-checkbox-label">
                  <div className="filter-checkbox">
                    <div className={`filter-checkbox-inner ${tempFilterState.statuses.length === 0 ? 'checked' : ''}`}>
                      {tempFilterState.statuses.length === 0 && (
                        <img src={`${BASE}/icons/material.svg`} alt="" />
                      )}
                    </div>
                  </div>
                  <span className="filter-checkbox-text" onClick={() => handleStatusFilterToggle('all')}>All</span>
                </label>
                {availableStatuses.map(status => (
                  <label key={status} className="filter-checkbox-label">
                    <div className="filter-checkbox">
                      <div className={`filter-checkbox-inner ${tempFilterState.statuses.includes(status) ? 'checked' : ''}`}>
                        {tempFilterState.statuses.includes(status) && (
                          <img src={`${BASE}/icons/material.svg`} alt="" />
                        )}
                      </div>
                    </div>
                    <span className="filter-checkbox-text" onClick={() => handleStatusFilterToggle(status)}>{getStatusLabel(status)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="clear-all-btn" onClick={handleClearAll}>Clear All</button>
            <button className="apply-btn" onClick={handleApplyFilters}>
              Apply{getActiveFilterCount() > 0 ? `(${getActiveFilterCount()})` : ''}
            </button>
          </div>
        </div>
      </>
    );
  };

  const totalTasks = worklist?.data.total_tasks || 0;
  const totalClients = worklist?.data.total_clients || 0;
  const currentPage = worklist?.pagination?.page || 1;
  const totalPages = worklist?.pagination?.total_pages || 1;
  const totalItems = worklist?.pagination?.total_items || totalTasks;
  const pageSize = filters.page_size || 10;
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button 
          className={`filter-btn ${filterPanelOpen ? 'active' : ''}`} 
          onClick={openFilterPanel}
        >
          <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: 16, height: 16 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('flat')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('hierarchical')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchy" />
          </button>
        </div>
      </div>
      <div className="worklist-container">
        {loading && <div className="loading-spinner">Loading...</div>}
        {error && <div className="error-message">{error}</div>}
        {!loading && !error && worklist && viewMode === 'hierarchical' && worklist.data.clients.length === 0 && (
          <div className="empty-state">No tasks assigned to you.</div>
        )}
        {!loading && !error && worklist && viewMode === 'hierarchical' && renderHierarchicalView()}
        {!loading && !error && worklist && viewMode === 'flat' && renderFlatTableView()}
      </div>
      <div className="worklist-footer">
        <div className="footer-left">
          <span className="footer-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="page-size-selector">
            <span className="footer-text">Results per page</span>
            <select
              className="page-size-select"
              value={filters.page_size}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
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
              className={`pagination-number ${currentPage === page ? 'active' : ''}`}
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
            <img src={`${BASE}/icons/svg-77.svg`} alt="Next" style={{ transform: 'rotate(180deg)' }} />
          </button>
        </div>
      </div>
      <div className="page-footer">
        <span className="copyright">© 2026 Accenture. All rights reserved.</span>
      </div>
      {renderFilterPanel()}
    </div>
  );
};

export default WorklistPage;