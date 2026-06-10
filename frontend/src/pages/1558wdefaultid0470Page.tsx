import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_tasks, update_task_status, get_task_filters } from '../api-client';
import type { Task, TaskListResponse, TaskListParams, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTaskTypesSelected, setAllTaskTypesSelected] = useState(true);
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response: TaskListResponse = await get_tasks({
        search: params.search || undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || order,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
        client_id: params.client_id,
        project_id: params.project_id,
        task_type: params.task_type,
      });
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, pagination.page, pagination.page_size]);
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_task_filters();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);
  useEffect(() => {
    loadTasks({ search });
    loadFilterOptions();
  }, []);
  useEffect(() => {
    const interval = setInterval(() => {
      const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
      const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
      const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
      loadTasks({ search, sort_by: sortBy, order, page: pagination.page, page_size: pagination.page_size, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, order, pagination.page, pagination.page_size, loadTasks, selectedClients, selectedProjects, selectedTaskTypes, allClientsSelected, allProjectsSelected, allTaskTypesSelected]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
      const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
      const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
      loadTasks({ search: value, page: 1, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (column: string) => {
    const newOrder = sortBy === column && order === 'asc' ? 'desc' : 'asc';
    setSortBy(column);
    setOrder(newOrder);
    const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
    const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
    const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
    loadTasks({ search, sort_by: column, order: newOrder, page: 1, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
    const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
    const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
    loadTasks({ search, page: newPage, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
    const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
    const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
    loadTasks({ search, page: 1, page_size: newSize, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
  };
  const handleViewModeChange = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    }
  };
  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
    setAllClientsSelected(false);
  };
  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
    setAllProjectsSelected(false);
  };
  const toggleTaskTypeFilter = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
    setAllTaskTypesSelected(false);
  };
  const toggleAllClients = () => {
    setAllClientsSelected(true);
    setSelectedClients(new Set());
  };
  const toggleAllProjects = () => {
    setAllProjectsSelected(true);
    setSelectedProjects(new Set());
  };
  const toggleAllTaskTypes = () => {
    setAllTaskTypesSelected(true);
    setSelectedTaskTypes(new Set());
  };
  const handleClearAll = () => {
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTaskTypesSelected(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const handleApplyFilters = () => {
    const clientIds = allClientsSelected ? undefined : Array.from(selectedClients);
    const projectIds = allProjectsSelected ? undefined : Array.from(selectedProjects);
    const taskTypes = allTaskTypesSelected ? undefined : Array.from(selectedTaskTypes);
    loadTasks({ search, page: 1, client_id: clientIds, project_id: projectIds, task_type: taskTypes });
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.size > 0) count++;
    if (!allProjectsSelected && selectedProjects.size > 0) count++;
    if (!allTaskTypesSelected && selectedTaskTypes.size > 0) count++;
    return count;
  };
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  if (error && !loading) {
    return (
      <div className="worklist-page">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadTasks({ search })}>Retry</button>
        </div>
      </div>
    );
  }
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-input-wrapper">
          <img src={`${import.meta.env.BASE_URL}icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel ? 'filter-btn-active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
          <img src={`${import.meta.env.BASE_URL}icons/material.svg`} alt="filter" style={{width:'18px',height:'18px'}} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('flat')}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-107.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('grouped')}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-108.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="task-table-wrapper">
          <div className="task-table-header">
            <button className="task-table-header-cell col-client" onClick={() => handleSort('client_name')}>
              <span className="task-table-header-text">Client</span>
              <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="task-table-header-sort" />
            </button>
            <button className="task-table-header-cell col-project" onClick={() => handleSort('project_name')}>
              <span className="task-table-header-text">Project</span>
              <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="task-table-header-sort" />
            </button>
            <button className="task-table-header-cell col-step" onClick={() => handleSort('step_name')}>
              <span className="task-table-header-text">Step</span>
              <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="task-table-header-sort" />
            </button>
            <button className="task-table-header-cell col-task" onClick={() => handleSort('task_type')}>
              <span className="task-table-header-text">Task</span>
              <img src={`${import.meta.env.BASE_URL}icons/svg-109.svg`} alt="sort" className="task-table-header-sort" />
            </button>
            <div className="task-table-header-cell col-status">
              <span className="task-table-header-text">Status</span>
            </div>
            <div className="task-table-header-cell col-action" />
          </div>
          {loading ? (
            [1,2,3,4,5,6,7,8,9,10].map(i => (
              <div key={i} className="task-table-row">
                <div className="task-table-cell col-client"><div className="loading-skeleton" style={{height:'20px',width:'60%'}} /></div>
                <div className="task-table-cell col-project"><div className="loading-skeleton" style={{height:'20px',width:'70%'}} /></div>
                <div className="task-table-cell col-step"><div className="loading-skeleton" style={{height:'20px',width:'65%'}} /></div>
                <div className="task-table-cell col-task"><div className="loading-skeleton" style={{height:'20px',width:'50%'}} /></div>
                <div className="task-table-cell col-status"><div className="loading-skeleton" style={{height:'28px',width:'100px'}} /></div>
                <div className="task-table-cell col-action" />
              </div>
            ))
          ) : tasks.length === 0 ? (
            <div className="empty-state">No tasks pending</div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="task-table-row">
                <div className="task-table-cell col-client">
                  <span className="task-client-name">{task.client_name}</span>
                </div>
                <div className="task-table-cell col-project">
                  <span className="task-project-name">{task.project_name}</span>
                </div>
                <div className="task-table-cell col-step">
                  <span className="task-step-name">{task.step_name}</span>
                </div>
                <div className="task-table-cell col-task">
                  <div className="task-type">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-text">{task.task_type}</span>
                  </div>
                </div>
                <div className="task-table-cell col-status">
                  <button
                    className={`status-btn ${task.status === 'Completed' ? 'completed' : 'pending'}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    {task.status === 'Completed' ? (
                      <>
                        <span>Completed</span>
                        <img src={`${import.meta.env.BASE_URL}icons/svg-114.svg`} alt="check" className="status-btn-icon" />
                      </>
                    ) : (
                      updatingTask === task.id ? 'Updating...' : 'Mark as Completed'
                    )}
                  </button>
                </div>
                <div className="task-table-cell col-action">
                  <button className="task-action-btn" onClick={() => {}}>
                    <div style={{width:'16px',height:'16px',background:'white',borderRadius:'2px'}} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {showFilterPanel && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <div className="filter-section-title">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input type="checkbox" checked={allClientsSelected} onChange={toggleAllClients} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input type="checkbox" checked={!allClientsSelected && selectedClients.has(client.id)} onChange={() => toggleClientFilter(client.id)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input type="checkbox" checked={allProjectsSelected} onChange={toggleAllProjects} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input type="checkbox" checked={!allProjectsSelected && selectedProjects.has(project.id)} onChange={() => toggleProjectFilter(project.id)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input type="checkbox" checked={allTaskTypesSelected} onChange={toggleAllTaskTypes} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input type="checkbox" checked={!allTaskTypesSelected && selectedTaskTypes.has(taskType)} onChange={() => toggleTaskTypeFilter(taskType)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply({getActiveFilterCount()})</button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`pagination-btn ${pagination.page === p ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${import.meta.env.BASE_URL}icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
    </div>
  );
}