import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Task, TaskListParams, TaskFilterOptions } from '../types';
import { get_tasks, get_task_filter_options, update_task_status } from '../api-client';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAllChecked, setClientAllChecked] = useState(true);
  const [projectAllChecked, setProjectAllChecked] = useState(true);
  const [taskAllChecked, setTaskAllChecked] = useState(true);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_task_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error(e);
    }
  }, []);
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);
  useEffect(() => {
    loadTasks({
      search: search || undefined,
      sort_by: sortBy,
      order: sortOrder,
      page: pagination.page,
      page_size: pageSize,
      client_id: selectedClients.size > 0 && !clientAllChecked ? Array.from(selectedClients) : undefined,
      project_id: selectedProjects.size > 0 && !projectAllChecked ? Array.from(selectedProjects) : undefined,
      task_type: selectedTaskTypes.size > 0 && !taskAllChecked ? Array.from(selectedTaskTypes) : undefined,
    });
  }, [sortBy, sortOrder, pagination.page, pageSize, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({
        search: search || undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: pagination.page,
        page_size: pageSize,
        client_id: selectedClients.size > 0 && !clientAllChecked ? Array.from(selectedClients) : undefined,
        project_id: selectedProjects.size > 0 && !projectAllChecked ? Array.from(selectedProjects) : undefined,
        task_type: selectedTaskTypes.size > 0 && !taskAllChecked ? Array.from(selectedTaskTypes) : undefined,
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, sortOrder, pagination.page, pageSize, loadTasks, selectedClients, selectedProjects, selectedTaskTypes, clientAllChecked, projectAllChecked, taskAllChecked]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({
        search: value || undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pageSize,
        client_id: selectedClients.size > 0 && !clientAllChecked ? Array.from(selectedClients) : undefined,
        project_id: selectedProjects.size > 0 && !projectAllChecked ? Array.from(selectedProjects) : undefined,
        task_type: selectedTaskTypes.size > 0 && !taskAllChecked ? Array.from(selectedTaskTypes) : undefined,
      });
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingTaskId(null);
    }
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };
  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleClientAllChange = (checked: boolean) => {
    setClientAllChecked(checked);
    if (checked) {
      setSelectedClients(new Set());
    }
  };
  const handleClientChange = (clientId: string, checked: boolean) => {
    const newSet = new Set(selectedClients);
    if (checked) {
      newSet.add(clientId);
    } else {
      newSet.delete(clientId);
    }
    setSelectedClients(newSet);
    setClientAllChecked(false);
  };
  const handleProjectAllChange = (checked: boolean) => {
    setProjectAllChecked(checked);
    if (checked) {
      setSelectedProjects(new Set());
    }
  };
  const handleProjectChange = (projectId: string, checked: boolean) => {
    const newSet = new Set(selectedProjects);
    if (checked) {
      newSet.add(projectId);
    } else {
      newSet.delete(projectId);
    }
    setSelectedProjects(newSet);
    setProjectAllChecked(false);
  };
  const handleTaskAllChange = (checked: boolean) => {
    setTaskAllChecked(checked);
    if (checked) {
      setSelectedTaskTypes(new Set());
    }
  };
  const handleTaskTypeChange = (taskType: string, checked: boolean) => {
    const newSet = new Set(selectedTaskTypes);
    if (checked) {
      newSet.add(taskType);
    } else {
      newSet.delete(taskType);
    }
    setSelectedTaskTypes(newSet);
    setTaskAllChecked(false);
  };
  const handleClearAll = () => {
    setClientAllChecked(true);
    setProjectAllChecked(true);
    setTaskAllChecked(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const handleApplyFilters = () => {
    loadTasks({
      search: search || undefined,
      sort_by: sortBy,
      order: sortOrder,
      page: 1,
      page_size: pageSize,
      client_id: selectedClients.size > 0 && !clientAllChecked ? Array.from(selectedClients) : undefined,
      project_id: selectedProjects.size > 0 && !projectAllChecked ? Array.from(selectedProjects) : undefined,
      task_type: selectedTaskTypes.size > 0 && !taskAllChecked ? Array.from(selectedTaskTypes) : undefined,
    });
    setPagination(prev => ({ ...prev, page: 1 }));
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAllChecked && selectedClients.size > 0) count += selectedClients.size;
    if (!projectAllChecked && selectedProjects.size > 0) count += selectedProjects.size;
    if (!taskAllChecked && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };
  const activeFilterCount = getActiveFilterCount();
  const totalPages = pagination.total_pages;
  const startItem = (pagination.page - 1) * pageSize + 1;
  const endItem = Math.min(pagination.page * pageSize, pagination.total_items);
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-input-container">
          <img src="/icons/svg-106.svg" alt="search" className="search-icon" style={{ width: '16px', height: '16px' }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${showFilterPanel ? 'filter-btn-active' : ''}`} onClick={() => setShowFilterPanel(!showFilterPanel)}>
          <div className="filter-icon-placeholder" />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
          >
            <img src="/icons/svg-107.svg" alt="list view" style={{ width: '16px', height: '16px' }} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            <img src="/icons/svg-108.svg" alt="grouped view" style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="task-table-container">
          <div className="task-table-header">
            <button className="table-header-cell col-client" onClick={() => handleSort('client_name')}>
              <span>Client</span>
              <img src="/icons/svg-109.svg" alt="sort" style={{ width: '12px', height: '12px' }} />
            </button>
            <button className="table-header-cell col-project" onClick={() => handleSort('project_name')}>
              <span>Project</span>
              <img src="/icons/svg-109.svg" alt="sort" style={{ width: '12px', height: '12px' }} />
            </button>
            <button className="table-header-cell col-step" onClick={() => handleSort('step_name')}>
              <span>Step</span>
              <img src="/icons/svg-109.svg" alt="sort" style={{ width: '12px', height: '12px' }} />
            </button>
            <button className="table-header-cell col-task" onClick={() => handleSort('task_type')}>
              <span>Task</span>
              <img src="/icons/svg-109.svg" alt="sort" style={{ width: '12px', height: '12px' }} />
            </button>
            <div className="table-header-cell col-status">
              <span>Status</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-state">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="skeleton-row">
                  <div className="skeleton-cell client loading-skeleton" />
                  <div className="skeleton-cell project loading-skeleton" />
                  <div className="skeleton-cell step loading-skeleton" />
                  <div className="skeleton-cell task loading-skeleton" />
                  <div className="skeleton-cell status loading-skeleton" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="error-state">
              <span>Unable to load tasks. Please try again.</span>
              <button className="retry-btn" onClick={() => loadTasks({ page: 1, page_size: pageSize })}>Retry</button>
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-text">No tasks found</span>
            </div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="task-row">
                <div className="task-cell client">
                  <span className="client-name">{task.client_name}</span>
                </div>
                <div className="task-cell project">
                  <span className="project-name">{task.project_name}</span>
                </div>
                <div className="task-cell step">
                  <span className="step-name">{task.step_name}</span>
                </div>
                <div className="task-cell task-type">
                  <span className={`task-type-indicator ${getTaskTypeClass(task.task_type)}`} />
                  <span className="task-type-label">{task.task_type}</span>
                </div>
                <div className="task-cell status">
                  <button
                    className={`status-btn ${task.status}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingTaskId === task.id}
                  >
                    {task.status === 'completed' ? (
                      <>
                        <span>Completed</span>
                        <img src="/icons/svg-114.svg" alt="check" style={{ width: '13px', height: '13px' }} />
                      </>
                    ) : (
                      updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'
                    )}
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
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={clientAllChecked}
                      onChange={(e) => handleClientAllChange(e.target.checked)}
                    />
                    <span className="checkbox-custom"></span>
                    <span className="filter-label">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedClients.has(client.id)}
                        onChange={(e) => handleClientChange(client.id, e.target.checked)}
                      />
                      <span className="checkbox-custom"></span>
                      <span className="filter-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={projectAllChecked}
                      onChange={(e) => handleProjectAllChange(e.target.checked)}
                    />
                    <span className="checkbox-custom"></span>
                    <span className="filter-label">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedProjects.has(project.id)}
                        onChange={(e) => handleProjectChange(project.id, e.target.checked)}
                      />
                      <span className="checkbox-custom"></span>
                      <span className="filter-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={taskAllChecked}
                      onChange={(e) => handleTaskAllChange(e.target.checked)}
                    />
                    <span className="checkbox-custom"></span>
                    <span className="filter-label">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has(taskType)}
                        onChange={(e) => handleTaskTypeChange(taskType, e.target.checked)}
                      />
                      <span className="checkbox-custom"></span>
                      <span className="filter-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div className="page-size-selector">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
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
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
          >
            <img src="/icons/svg-125.svg" alt="prev" style={{ width: '16px', height: '16px' }} />
          </button>
          {[...Array(Math.min(totalPages, 2))].map((_, i) => (
            <button
              key={i + 1}
              className={`page-btn ${pagination.page === i + 1 ? 'active' : ''}`}
              onClick={() => setPagination(prev => ({ ...prev, page: i + 1 }))}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="page-btn"
            disabled={pagination.page === totalPages || totalPages === 0}
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
          >
            <img src="/icons/svg-126.svg" alt="next" style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>
    </div>
  );
}