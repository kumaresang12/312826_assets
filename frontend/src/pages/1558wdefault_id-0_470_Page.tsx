import React, { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, update_task_status, get_clients, get_projects } from '../api-client';
import type { Task, TaskListParams, TaskStatus, TaskType, GroupedTasksResponse, ClientGroup, ProjectGroup, Client, Project } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
interface FilterState {
  selectedClients: Set<string>;
  selectedProjects: Set<string>;
  selectedTaskTypes: Set<TaskType>;
}
const WorklistPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filterState, setFilterState] = useState<FilterState>({
    selectedClients: new Set(),
    selectedProjects: new Set(),
    selectedTaskTypes: new Set(),
  });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    selectedClients: new Set(),
    selectedProjects: new Set(),
    selectedTaskTypes: new Set(),
  });
  useEffect(() => {
    const loadFilterData = async () => {
      try {
        const [clientsRes, projectsRes] = await Promise.all([
          get_clients({ page_size: 100 }),
          get_projects({ page_size: 100 }),
        ]);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        console.error('Failed to load filter data:', e);
      }
    };
    loadFilterData();
  }, []);
  const getActiveFilterCount = () => {
    return appliedFilters.selectedClients.size + appliedFilters.selectedProjects.size + appliedFilters.selectedTaskTypes.size;
  };
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalItems(response.total_items);
      setTotalPages(response.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped(params);
      setGroupedData(response);
      const clientIds = new Set(response.clients.map(c => c.client_id));
      const projectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedClients(clientIds);
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const buildFilterParams = useCallback((): TaskListParams => {
    const params: TaskListParams = { search, sort_by: sortBy, order, page, page_size: pageSize };
    if (appliedFilters.selectedClients.size === 1) {
      params.client_id = Array.from(appliedFilters.selectedClients)[0];
    }
    if (appliedFilters.selectedProjects.size === 1) {
      params.project_id = Array.from(appliedFilters.selectedProjects)[0];
    }
    if (appliedFilters.selectedTaskTypes.size === 1) {
      params.task_type = Array.from(appliedFilters.selectedTaskTypes)[0];
    }
    return params;
  }, [search, sortBy, order, page, pageSize, appliedFilters]);
  useEffect(() => {
    const params = buildFilterParams();
    if (viewMode === 'flat') {
      loadTasks(params);
    } else {
      loadGroupedTasks({ search, page, page_size: pageSize });
    }
  }, [viewMode, sortBy, order, page, pageSize, loadTasks, loadGroupedTasks, search, appliedFilters, buildFilterParams]);
  useEffect(() => {
    const interval = setInterval(() => {
      const params = buildFilterParams();
      if (viewMode === 'flat') {
        loadTasks(params);
      } else {
        loadGroupedTasks({ search, page, page_size: pageSize });
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [viewMode, search, sortBy, order, page, pageSize, loadTasks, loadGroupedTasks, appliedFilters, buildFilterParams]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setPage(1); }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
    setPage(1);
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingId(task.id);
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      } else if (groupedData) {
        const newClients = groupedData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === updated.id ? updated : t)
          }))
        }));
        setGroupedData({ ...groupedData, clients: newClients });
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handlePageChange = (newPage: number) => {
    const maxPages = viewMode === 'flat' ? totalPages : (groupedData?.total_pages || 1);
    if (newPage >= 1 && newPage <= maxPages) {
      setPage(newPage);
    }
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setPage(1);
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
  const handleFilterClientToggle = (clientId: string) => {
    setFilterState(prev => {
      const next = new Set(prev.selectedClients);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return { ...prev, selectedClients: next };
    });
  };
  const handleFilterProjectToggle = (projectId: string) => {
    setFilterState(prev => {
      const next = new Set(prev.selectedProjects);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return { ...prev, selectedProjects: next };
    });
  };
  const handleFilterTaskTypeToggle = (taskType: TaskType) => {
    setFilterState(prev => {
      const next = new Set(prev.selectedTaskTypes);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return { ...prev, selectedTaskTypes: next };
    });
  };
  const handleFilterClientAll = () => {
    setFilterState(prev => ({ ...prev, selectedClients: new Set() }));
  };
  const handleFilterProjectAll = () => {
    setFilterState(prev => ({ ...prev, selectedProjects: new Set() }));
  };
  const handleFilterTaskTypeAll = () => {
    setFilterState(prev => ({ ...prev, selectedTaskTypes: new Set() }));
  };
  const handleClearAllFilters = () => {
    setFilterState({
      selectedClients: new Set(),
      selectedProjects: new Set(),
      selectedTaskTypes: new Set(),
    });
  };
  const handleApplyFilters = () => {
    setAppliedFilters({ ...filterState });
    setShowFilterPanel(false);
    setPage(1);
  };
  const handleOpenFilterPanel = () => {
    setFilterState({ ...appliedFilters });
    setShowFilterPanel(true);
  };
  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, totalItems);
  const renderSortIcon = (field: SortField) => (
    <svg className="sort-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M6 2L8 4H4L6 2Z" fill={sortBy === field && order === 'asc' ? '#1B203C' : '#75787A'} />
      <path d="M6 10L8 8H4L6 10Z" fill={sortBy === field && order === 'desc' ? '#1B203C' : '#75787A'} />
    </svg>
  );
  const renderChevron = (expanded: boolean, size: number = 16) => (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <path d={expanded ? "M4 6L8 10L12 6" : "M6 4L10 8L6 12"} stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
  const renderCheckbox = (checked: boolean) => (
    <div className={`filter-checkbox ${checked ? 'checked' : ''}`}>
      {checked && (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      )}
    </div>
  );
  const renderStatusButton = (task: Task) => (
    <button
      className={`status-btn ${task.status}`}
      onClick={(e) => { e.stopPropagation(); handleStatusToggle(task); }}
      disabled={updatingId === task.id}
    >
      {task.status === 'completed' ? (
        <>
          Completed
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M2 6.5L5 9.5L11 3.5" stroke="#59C0B7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </>
      ) : updatingId === task.id ? 'Updating...' : 'Mark as Completed'}
    </button>
  );
  const renderFilterPanel = () => {
    const pendingFilterCount = filterState.selectedClients.size + filterState.selectedProjects.size + filterState.selectedTaskTypes.size;
    const clientsAllSelected = filterState.selectedClients.size === 0;
    const projectsAllSelected = filterState.selectedProjects.size === 0;
    const taskTypesAllSelected = filterState.selectedTaskTypes.size === 0;
    return (
      <>
        <div className="filter-overlay" onClick={() => setShowFilterPanel(false)} />
        <div className="filter-panel">
          <div className="filter-panel-header">Filters</div>
          <div className="filter-panel-body">
            <div>
              <div className="filter-column-title">Client</div>
              <div className="filter-option" onClick={handleFilterClientAll}>
                {renderCheckbox(clientsAllSelected)}
                <span>All</span>
              </div>
              {clients.map(client => (
                <div key={client.id} className="filter-option" onClick={() => handleFilterClientToggle(client.id)}>
                  {renderCheckbox(filterState.selectedClients.has(client.id))}
                  <span>{client.name}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="filter-column-title">Project</div>
              <div className="filter-option" onClick={handleFilterProjectAll}>
                {renderCheckbox(projectsAllSelected)}
                <span>All</span>
              </div>
              {projects.map(project => (
                <div key={project.id} className="filter-option" onClick={() => handleFilterProjectToggle(project.id)}>
                  {renderCheckbox(filterState.selectedProjects.has(project.id))}
                  <span>{project.name}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="filter-column-title">Task</div>
              <div className="filter-option" onClick={handleFilterTaskTypeAll}>
                {renderCheckbox(taskTypesAllSelected)}
                <span>All</span>
              </div>
              {TASK_TYPE_OPTIONS.map(taskType => (
                <div key={taskType} className="filter-option" onClick={() => handleFilterTaskTypeToggle(taskType)}>
                  {renderCheckbox(filterState.selectedTaskTypes.has(taskType))}
                  <span>{taskType}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={handleApplyFilters}>
              Apply{pendingFilterCount > 0 ? `(${pendingFilterCount})` : ''}
            </button>
          </div>
        </div>
      </>
    );
  };
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <>
        <div className="accordion-container">
          {groupedData.clients.map((client: ClientGroup) => (
            <div key={client.client_id} className="client-accordion">
              <div className="client-header" onClick={() => toggleClient(client.client_id)}>
                <div className={`client-chevron ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}>
                  {renderChevron(expandedClients.has(client.client_id))}
                </div>
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
              </div>
              {expandedClients.has(client.client_id) && (
                <div>
                  {client.projects.map((project: ProjectGroup) => (
                    <div key={project.project_id} className="project-accordion">
                      <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                        <div className={`project-chevron ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}>
                          {renderChevron(expandedProjects.has(project.project_id), 14)}
                        </div>
                        <span className="project-name">{project.project_name}</span>
                        <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                      </div>
                      {expandedProjects.has(project.project_id) && (
                        <div>
                          <div className="task-table-header">
                            <div className="task-table-header-cell">Step</div>
                            <div className="task-table-header-cell">Task</div>
                            <div className="task-table-header-cell">Status</div>
                          </div>
                          {project.tasks.map((task: Task) => (
                            <div key={task.id} className="task-row">
                              <div className="task-step">{task.step_name}</div>
                              <div className="task-type-cell">
                                <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                                <span className="task-type-label">{task.task_type}</span>
                              </div>
                              <div>{renderStatusButton(task)}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="grouped-pagination">
          <span className="grouped-pagination-info">
            {groupedData.total_tasks} task{groupedData.total_tasks !== 1 ? 's' : ''} across {groupedData.total_clients} client{groupedData.total_clients !== 1 ? 's' : ''}
          </span>
          <div className="grouped-page-size">
            <span className="grouped-page-size-label">Clients per page</span>
            <select className="grouped-page-size-select" value={pageSize} onChange={handlePageSizeChange}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </>
    );
  };
  const renderFlatView = () => (
    <>
      <div className="table-container">
        <div className="table-header">
          <div className="table-header-cell" onClick={() => handleSort('client_name')}>
            Client {renderSortIcon('client_name')}
          </div>
          <div className="table-header-cell" onClick={() => handleSort('project_name')}>
            Project {renderSortIcon('project_name')}
          </div>
          <div className="table-header-cell" onClick={() => handleSort('step_name')}>
            Step {renderSortIcon('step_name')}
          </div>
          <div className="table-header-cell" onClick={() => handleSort('task_type')}>
            Task {renderSortIcon('task_type')}
          </div>
          <div className="table-header-cell">Status</div>
          <div className="table-header-cell" />
        </div>
        {loading ? (
          [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
            <div key={i} className="table-row">
              <div className="loading-skeleton" style={{ height: 20, width: '60%' }} />
              <div className="loading-skeleton" style={{ height: 20, width: '70%' }} />
              <div className="loading-skeleton" style={{ height: 20, width: '50%' }} />
              <div className="loading-skeleton" style={{ height: 20, width: '40%' }} />
              <div className="loading-skeleton" style={{ height: 28, width: '80%' }} />
              <div />
            </div>
          ))
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="8" y="8" width="32" height="32" rx="4" stroke="#75787A" strokeWidth="2"/>
              <path d="M16 24H32M16 32H24" stroke="#75787A" strokeWidth="2"/>
            </svg>
            <span className="empty-state-text">
              {search || getActiveFilterCount() > 0 ? 'No matching tasks found' : 'No tasks pending'}
            </span>
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="table-row">
              <div className="cell-client">{task.client_name}</div>
              <div className="cell-text">{task.project_name}</div>
              <div className="cell-text">{task.step_name}</div>
              <div className="cell-task-type">
                <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                <span className="task-type-text">{task.task_type}</span>
              </div>
              <div>{renderStatusButton(task)}</div>
              <div />
            </div>
          ))
        )}
      </div>
      {!loading && tasks.length > 0 && (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startIndex}–{endIndex} of {totalItems} results
            </span>
            <div className="page-size-select">
              <span className="pagination-text">Results per page</span>
              <select className="page-size-dropdown" value={pageSize} onChange={handlePageSizeChange}>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => handlePageChange(page - 1)} disabled={page === 1} aria-label="Previous page">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 4L6 8L10 12" stroke="#75787A" strokeWidth="1.5"/>
              </svg>
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button key={pageNum} className={`pagination-btn ${page === pageNum ? 'active' : ''}`} onClick={() => handlePageChange(pageNum)}>
                  {pageNum}
                </button>
              );
            })}
            <button className="pagination-btn" onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} aria-label="Next page">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 4L10 8L6 12" stroke="#75787A" strokeWidth="1.5"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
  if (error) {
    return (
      <div className="error-state">
        <span>Unable to load tasks. Please try again.</span>
        <button className="retry-btn" onClick={() => viewMode === 'flat' ? loadTasks(buildFilterParams()) : loadGroupedTasks({ search, page, page_size: pageSize })}>
          Retry
        </button>
      </div>
    );
  }
  const activeFilterCount = getActiveFilterCount();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="#75787A" strokeWidth="1.5"/>
            <path d="M11 11L14 14" stroke="#75787A" strokeWidth="1.5"/>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="filter-btn-wrapper">
          <button 
            className={`toolbar-btn ${showFilterPanel || activeFilterCount > 0 ? 'active' : ''}`} 
            aria-label="Filter"
            onClick={handleOpenFilterPanel}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M2 4H16M4 9H14M6 14H12" stroke={showFilterPanel || activeFilterCount > 0 ? '#1B203C' : '#75787A'} strokeWidth="1.5"/>
            </svg>
          </button>
          {showFilterPanel && renderFilterPanel()}
        </div>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => { setViewMode('flat'); setPage(1); }}
            aria-label="List view"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4H14" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M2 8H14" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M2 12H14" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => { setViewMode('grouped'); setPage(1); }}
            aria-label="Grouped view"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="11" y="11" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <rect x="1" y="11" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <rect x="6" y="1" width="4" height="4" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M3 8V11M8 5V8" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M8 8H13" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
          </button>
        </div>
      </div>
      {loading && viewMode === 'grouped' ? (
        <div className="accordion-container">
          {[1, 2, 3].map(i => (
            <div key={i} style={{ padding: '16px' }}>
              <div className="loading-skeleton" style={{ height: 24, width: '30%', marginBottom: 12 }} />
              <div className="loading-skeleton" style={{ height: 20, width: '50%', marginBottom: 8 }} />
              <div className="loading-skeleton" style={{ height: 20, width: '40%' }} />
            </div>
          ))}
        </div>
      ) : viewMode === 'grouped' ? renderGroupedView() : renderFlatView()}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default WorklistPage;