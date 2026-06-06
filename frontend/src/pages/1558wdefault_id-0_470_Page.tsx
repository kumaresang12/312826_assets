import React, { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, get_task_filter_options, update_task_status } from '../api-client';
import type { Task, TaskListParams, GroupedTasksParams, TaskFilterOptions, Pagination, GroupedTasksResponse } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [groupedFilters, setGroupedFilters] = useState<GroupedTasksParams>({ clients_page: 1, clients_per_page: 10 });
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTaskTypesSelected, setAllTaskTypesSelected] = useState(true);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadGroupedTasks = useCallback(async (params: GroupedTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped(params);
      setGroupedData(res);
      setPagination(res.pagination);
      const clientIds = new Set(res.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      res.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_task_filter_options();
      setFilterOptions(opts);
    } catch (e) { console.error(e); }
  }, []);
  useEffect(() => {
    if (viewMode === 'flat') {
      loadTasks(filters);
    } else {
      loadGroupedTasks(groupedFilters);
    }
    loadFilterOptions();
  }, [viewMode]);
  useEffect(() => {
    const interval = setInterval(() => {
      if (viewMode === 'flat') {
        loadTasks(filters);
      } else {
        loadGroupedTasks(groupedFilters);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, groupedFilters, viewMode, loadTasks, loadGroupedTasks]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'flat') {
        const newFilters = { ...filters, search: search || undefined, page: 1 };
        setFilters(newFilters);
        loadTasks(newFilters);
      } else {
        const newFilters = { ...groupedFilters, search: search || undefined, clients_page: 1 };
        setGroupedFilters(newFilters);
        loadGroupedTasks(newFilters);
      }
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);
  const handleSort = (field: string) => {
    const newOrder = filters.sort_by === field && filters.order === 'asc' ? 'desc' : 'asc';
    const newFilters = { ...filters, sort_by: field, order: newOrder, page: 1 };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handlePageChange = (page: number) => {
    if (viewMode === 'flat') {
      const newFilters = { ...filters, page };
      setFilters(newFilters);
      loadTasks(newFilters);
    } else {
      const newFilters = { ...groupedFilters, clients_page: page };
      setGroupedFilters(newFilters);
      loadGroupedTasks(newFilters);
    }
  };
  const handlePageSizeChange = (size: number) => {
    if (viewMode === 'flat') {
      const newFilters = { ...filters, page_size: size, page: 1 };
      setFilters(newFilters);
      loadTasks(newFilters);
    } else {
      const newFilters = { ...groupedFilters, clients_per_page: size, clients_page: 1 };
      setGroupedFilters(newFilters);
      loadGroupedTasks(newFilters);
    }
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      const updated = await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      } else if (groupedData) {
        const newClients = groupedData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? updated : t)
          }))
        }));
        setGroupedData({ ...groupedData, clients: newClients });
      }
      setToast(`Task marked as ${newStatus}`);
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handleToggleAllClients = () => {
    if (allClientsSelected) {
      setAllClientsSelected(false);
      setSelectedClients([]);
    } else {
      setAllClientsSelected(true);
      setSelectedClients([]);
    }
  };
  const handleToggleClient = (id: string) => {
    setAllClientsSelected(false);
    if (selectedClients.includes(id)) {
      setSelectedClients(selectedClients.filter(c => c !== id));
    } else {
      setSelectedClients([...selectedClients, id]);
    }
  };
  const handleToggleAllProjects = () => {
    if (allProjectsSelected) {
      setAllProjectsSelected(false);
      setSelectedProjects([]);
    } else {
      setAllProjectsSelected(true);
      setSelectedProjects([]);
    }
  };
  const handleToggleProject = (id: string) => {
    setAllProjectsSelected(false);
    if (selectedProjects.includes(id)) {
      setSelectedProjects(selectedProjects.filter(p => p !== id));
    } else {
      setSelectedProjects([...selectedProjects, id]);
    }
  };
  const handleToggleAllTaskTypes = () => {
    if (allTaskTypesSelected) {
      setAllTaskTypesSelected(false);
      setSelectedTaskTypes([]);
    } else {
      setAllTaskTypesSelected(true);
      setSelectedTaskTypes([]);
    }
  };
  const handleToggleTaskType = (type: string) => {
    setAllTaskTypesSelected(false);
    if (selectedTaskTypes.includes(type)) {
      setSelectedTaskTypes(selectedTaskTypes.filter(t => t !== type));
    } else {
      setSelectedTaskTypes([...selectedTaskTypes, type]);
    }
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.length > 0) count += selectedClients.length;
    if (!allProjectsSelected && selectedProjects.length > 0) count += selectedProjects.length;
    if (!allTaskTypesSelected && selectedTaskTypes.length > 0) count += selectedTaskTypes.length;
    return count;
  };
  const handleApplyFilters = () => {
    if (viewMode === 'flat') {
      const newFilters: TaskListParams = {
        ...filters,
        client_id: !allClientsSelected && selectedClients.length > 0 ? selectedClients : undefined,
        project_id: !allProjectsSelected && selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: !allTaskTypesSelected && selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
        page: 1
      };
      setFilters(newFilters);
      loadTasks(newFilters);
    } else {
      const newFilters: GroupedTasksParams = {
        ...groupedFilters,
        client_id: !allClientsSelected && selectedClients.length > 0 ? selectedClients : undefined,
        project_id: !allProjectsSelected && selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: !allTaskTypesSelected && selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
        clients_page: 1
      };
      setGroupedFilters(newFilters);
      loadGroupedTasks(newFilters);
    }
    setShowFilterPanel(false);
  };
  const handleClearFilters = () => {
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTaskTypesSelected(true);
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };
  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const getTaskDotClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const renderSortIcon = () => (
    <svg viewBox="0 0 12 12"><path d="M1 4h4M1 8h4M8 2v8M6 4l2-2 2 2M6 8l2 2 2-2"/></svg>
  );
  const handleViewModeChange = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
  };
  if (error) {
    return (
      <div className="page-container">
        <div className="error-state">
          <span className="error-text">Unable to load tasks. {error}</span>
          <button className="retry-btn" onClick={() => viewMode === 'flat' ? loadTasks(filters) : loadGroupedTasks(groupedFilters)}>Retry</button>
        </div>
      </div>
    );
  }
  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="grouped-table">
        {groupedData.clients.map(client => (
          <div key={client.client_id} className="client-group">
            <div className="client-header" onClick={() => toggleClientExpand(client.client_id)}>
              <svg className={`chevron-icon ${expandedClients.has(client.client_id) ? 'expanded' : ''}`} viewBox="0 0 16 16"><path d="M4 6l4 4 4-4"/></svg>
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
            </div>
            {expandedClients.has(client.client_id) && client.projects.map(project => (
              <div key={project.project_id} className="project-group">
                <div className="project-header" onClick={() => toggleProjectExpand(project.project_id)}>
                  <svg className={`chevron-icon small ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`} viewBox="0 0 14 14"><path d="M4 5l3 4 3-4"/></svg>
                  <span className="project-name">{project.project_name}</span>
                  <span className="project-meta">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
                </div>
                {expandedProjects.has(project.project_id) && (
                  <>
                    <div className="task-table-header">
                      <div className="task-col-step">STEP</div>
                      <div className="task-col-task">TASK</div>
                      <div className="task-col-status">STATUS</div>
                      <div className="task-col-action"></div>
                    </div>
                    {project.tasks.map(task => (
                      <div key={task.id} className="task-row-grouped">
                        <div className="task-col-step">
                          <span className="step-name">{task.step_name}</span>
                        </div>
                        <div className="task-col-task">
                          <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                          <span className="task-label">{task.task_type}</span>
                        </div>
                        <div className="task-col-status">
                          <button
                            className={`status-btn ${task.status}`}
                            onClick={(e) => { e.stopPropagation(); handleStatusToggle(task); }}
                            disabled={updatingTask === task.id}
                          >
                            {task.status === 'completed' ? 'Completed' : (updatingTask === task.id ? 'Updating...' : 'Mark as Completed')}
                          </button>
                        </div>
                        <div className="task-col-action">
                          <div className="row-action-grouped">
                            <svg viewBox="0 0 16 16"><path d="M3 8h9M8 3l5 5-5 5"/></svg>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };
  const renderFlatView = () => (
    <div className="data-table">
      <div className="table-header">
        <div className="table-header-cell" onClick={() => handleSort('client_name')}>
          <span>Client</span>{renderSortIcon()}
        </div>
        <div className="table-header-cell" onClick={() => handleSort('project_name')}>
          <span>Project</span>{renderSortIcon()}
        </div>
        <div className="table-header-cell" onClick={() => handleSort('step_name')}>
          <span>Step</span>{renderSortIcon()}
        </div>
        <div className="table-header-cell" onClick={() => handleSort('task_type')}>
          <span>Task</span>{renderSortIcon()}
        </div>
        <div className="table-header-cell"><span>Status</span></div>
        <div className="table-header-cell" />
      </div>
      {loading ? (
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
          <div key={i} className="table-row">
            <div className="loading-skeleton" style={{ height: 20, width: '60%' }} />
            <div className="loading-skeleton" style={{ height: 20, width: '70%' }} />
            <div className="loading-skeleton" style={{ height: 20, width: '65%' }} />
            <div className="loading-skeleton" style={{ height: 20, width: '50%' }} />
            <div className="loading-skeleton" style={{ height: 28, width: 100 }} />
            <div />
          </div>
        ))
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-text">No tasks pending</span>
        </div>
      ) : (
        tasks.map(task => (
          <div key={task.id} className="table-row">
            <div className="cell-client">{task.client_name}</div>
            <div className="cell-project">{task.project_name}</div>
            <div className="cell-step">{task.step_name}</div>
            <div className="cell-task">
              <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
              <span className="task-label">{task.task_type}</span>
            </div>
            <div>
              <button
                className={`status-btn ${task.status}`}
                onClick={() => handleStatusToggle(task)}
                disabled={updatingTask === task.id}
              >
                {task.status === 'completed' ? (
                  <>Completed<svg viewBox="0 0 13 13"><path d="M2 7l3 3 6-6"/></svg></>
                ) : (
                  updatingTask === task.id ? 'Updating...' : 'Mark as Completed'
                )}
              </button>
            </div>
            <div className="row-action">
              <svg viewBox="0 0 16 16"><path d="M3 8h9M8 3l5 5-5 5"/></svg>
            </div>
          </div>
        ))
      )}
    </div>
  );
  const renderFilterPanel = () => {
    if (!showFilterPanel || !filterOptions) return null;
    return (
      <div className="filter-panel-overlay">
        <div className="filter-panel">
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-content">
            <div className="filter-column">
              <div className="filter-column-label">CLIENT</div>
              <div className="filter-options">
                <div className="filter-option" onClick={handleToggleAllClients}>
                  <div className={`filter-checkbox ${allClientsSelected ? 'checked' : ''}`}>
                    {allClientsSelected && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.clients.map(c => (
                  <div key={c.id} className="filter-option" onClick={() => handleToggleClient(c.id)}>
                    <div className={`filter-checkbox ${!allClientsSelected && selectedClients.includes(c.id) ? 'checked' : ''}`}>
                      {!allClientsSelected && selectedClients.includes(c.id) && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                    </div>
                    <span className="filter-option-label">{c.name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="filter-column">
              <div className="filter-column-label">PROJECT</div>
              <div className="filter-options">
                <div className="filter-option" onClick={handleToggleAllProjects}>
                  <div className={`filter-checkbox ${allProjectsSelected ? 'checked' : ''}`}>
                    {allProjectsSelected && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.projects.map(p => (
                  <div key={p.id} className="filter-option" onClick={() => handleToggleProject(p.id)}>
                    <div className={`filter-checkbox ${!allProjectsSelected && selectedProjects.includes(p.id) ? 'checked' : ''}`}>
                      {!allProjectsSelected && selectedProjects.includes(p.id) && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                    </div>
                    <span className="filter-option-label">{p.name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="filter-column">
              <div className="filter-column-label">TASK</div>
              <div className="filter-options">
                <div className="filter-option" onClick={handleToggleAllTaskTypes}>
                  <div className={`filter-checkbox ${allTaskTypesSelected ? 'checked' : ''}`}>
                    {allTaskTypesSelected && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filterOptions.task_types.map(t => (
                  <div key={t} className="filter-option" onClick={() => handleToggleTaskType(t)}>
                    <div className={`filter-checkbox ${!allTaskTypesSelected && selectedTaskTypes.includes(t) ? 'checked' : ''}`}>
                      {!allTaskTypesSelected && selectedTaskTypes.includes(t) && <svg viewBox="0 0 10 10"><path d="M2 5l2 2 4-4"/></svg>}
                    </div>
                    <span className="filter-option-label">{t}</span>
                  </div>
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
  };
  return (
    <div className="page-container" style={{ position: 'relative' }}>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-container">
          <svg className="search-icon" viewBox="0 0 16 16"><circle cx="7" cy="7" r="5"/><path d="M11 11l4 4"/></svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel ? 'active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
          <svg viewBox="0 0 18 18"><path d="M2 4h14M4 9h10M6 14h6"/></svg>
        </button>
        <div className="view-toggle">
          <button className={`view-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => handleViewModeChange('flat')}>
            <svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12"/></svg>
          </button>
          <div className="view-divider" />
          <button className={`view-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewModeChange('grouped')}>
            <svg viewBox="0 0 16 16"><rect x="1" y="1" width="4" height="4"/><rect x="1" y="11" width="4" height="4"/><rect x="6" y="1" width="4" height="4"/><path d="M3 8v3M8 5v3"/></svg>
          </button>
        </div>
      </div>
      {renderFilterPanel()}
      {loading && viewMode === 'grouped' ? (
        <div className="grouped-table">
          {[1, 2, 3].map(i => (
            <div key={i} className="client-group">
              <div className="client-header">
                <div className="loading-skeleton" style={{ height: 21, width: 120 }} />
              </div>
            </div>
          ))}
        </div>
      ) : viewMode === 'grouped' ? renderGroupedView() : renderFlatView()}
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            {viewMode === 'grouped' && groupedData
              ? `${groupedData.total_tasks} tasks across ${groupedData.total_clients} clients`
              : `Showing ${((pagination.page - 1) * pagination.page_size) + 1}–${Math.min(pagination.page * pagination.page_size, pagination.total_items)} of ${pagination.total_items} results`}
          </span>
          <div className="page-size-select">
            <span className="pagination-text">{viewMode === 'grouped' ? 'Clients per page' : 'Results per page'}</span>
            <select
              className="page-size-dropdown"
              value={viewMode === 'grouped' ? (groupedFilters.clients_per_page || 10) : pagination.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="page-btn"
            disabled={pagination.page === 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <svg viewBox="0 0 16 16"><path d="M10 4l-4 4 4 4"/></svg>
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`page-btn ${pagination.page === p ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="page-btn"
            disabled={pagination.page === pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <svg viewBox="0 0 16 16"><path d="M6 4l4 4-4 4"/></svg>
          </button>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}