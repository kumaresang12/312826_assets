import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_task_filter_options, update_task_status } from '../api-client';
import type { TaskListResponse, Task, TaskListParams, TaskStatus, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const [tasksData, setTasksData] = useState<TaskListResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAllSelected, setClientAllSelected] = useState(true);
  const [projectAllSelected, setProjectAllSelected] = useState(true);
  const [taskAllSelected, setTaskAllSelected] = useState(true);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      setTasksData(res);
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
    const params: TaskListParams = {
      search,
      page,
      page_size: pageSize,
      sort_by: sortBy,
      order: sortOrder,
      client_name: clientAllSelected ? undefined : Array.from(selectedClients),
      project_name: projectAllSelected ? undefined : Array.from(selectedProjects),
      task_type: taskAllSelected ? undefined : Array.from(selectedTaskTypes)
    };
    loadTasks(params);
  }, [page, pageSize, sortBy, sortOrder, loadTasks]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: TaskListParams = {
        search,
        page: 1,
        page_size: pageSize,
        sort_by: sortBy,
        order: sortOrder,
        client_name: clientAllSelected ? undefined : Array.from(selectedClients),
        project_name: projectAllSelected ? undefined : Array.from(selectedProjects),
        task_type: taskAllSelected ? undefined : Array.from(selectedTaskTypes)
      };
      loadTasks(params);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as Completed' : 'Completed';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      if (tasksData) {
        const updated = {
          ...tasksData,
          items: tasksData.items.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        };
        setTasksData(updated);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setPage(1);
  };
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };
  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleClientToggle = (client: string) => {
    const next = new Set(selectedClients);
    if (next.has(client)) next.delete(client);
    else next.add(client);
    setSelectedClients(next);
    setClientAllSelected(false);
  };
  const handleProjectToggle = (project: string) => {
    const next = new Set(selectedProjects);
    if (next.has(project)) next.delete(project);
    else next.add(project);
    setSelectedProjects(next);
    setProjectAllSelected(false);
  };
  const handleTaskTypeToggle = (taskType: string) => {
    const next = new Set(selectedTaskTypes);
    if (next.has(taskType)) next.delete(taskType);
    else next.add(taskType);
    setSelectedTaskTypes(next);
    setTaskAllSelected(false);
  };
  const handleClientAllToggle = () => {
    setClientAllSelected(!clientAllSelected);
    if (!clientAllSelected) setSelectedClients(new Set());
  };
  const handleProjectAllToggle = () => {
    setProjectAllSelected(!projectAllSelected);
    if (!projectAllSelected) setSelectedProjects(new Set());
  };
  const handleTaskAllToggle = () => {
    setTaskAllSelected(!taskAllSelected);
    if (!taskAllSelected) setSelectedTaskTypes(new Set());
  };
  const handleClearAll = () => {
    setClientAllSelected(true);
    setProjectAllSelected(true);
    setTaskAllSelected(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const handleApplyFilters = () => {
    const params: TaskListParams = {
      search,
      page: 1,
      page_size: pageSize,
      sort_by: sortBy,
      order: sortOrder,
      client_name: clientAllSelected ? undefined : Array.from(selectedClients),
      project_name: projectAllSelected ? undefined : Array.from(selectedProjects),
      task_type: taskAllSelected ? undefined : Array.from(selectedTaskTypes)
    };
    loadTasks(params);
    setPage(1);
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAllSelected && selectedClients.size > 0) count += selectedClients.size;
    if (!projectAllSelected && selectedProjects.size > 0) count += selectedProjects.size;
    if (!taskAllSelected && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };
  const totalPages = tasksData?.pagination.total_pages || 1;
  const totalItems = tasksData?.pagination.total_items || 0;
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search">
          <img src={`${import.meta.env.BASE_URL}/icons/svg-106.svg`} alt="search" className="worklist-search-icon" />
          <input
            type="text"
            className="worklist-search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button
          className={`worklist-filter-btn ${showFilterPanel ? 'active' : ''}`}
          onClick={() => setShowFilterPanel(!showFilterPanel)}
          style={{ borderColor: showFilterPanel ? 'var(--color-secondary)' : undefined }}
        >
          <img src={`${import.meta.env.BASE_URL}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="worklist-view-toggle">
          <button className={`worklist-view-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-107.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="worklist-view-divider" />
          <button className={`worklist-view-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-108.svg`} alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="worklist-table-container">
          <div className="worklist-table-header">
            <div className="worklist-table-header-cell col-client" onClick={() => handleSort('client_name')}>
              <span>Client</span>
              <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </div>
            <div className="worklist-table-header-cell col-project" onClick={() => handleSort('project_name')}>
              <span>Project</span>
              <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </div>
            <div className="worklist-table-header-cell col-step" onClick={() => handleSort('step_name')}>
              <span>Step</span>
              <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </div>
            <div className="worklist-table-header-cell col-task" onClick={() => handleSort('task_type')}>
              <span>Task</span>
              <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </div>
            <div className="worklist-table-header-cell col-status">
              <span>Status</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-skeleton" style={{ width: '100%', height: 400 }} />
          ) : error ? (
            <div className="error-state">
              <p>Unable to load tasks. Please try again.</p>
              <button onClick={() => loadTasks({ search, page, page_size: pageSize, sort_by: sortBy, order: sortOrder })}>Retry</button>
            </div>
          ) : !tasksData || tasksData.items.length === 0 ? (
            <div className="empty-state">No tasks found</div>
          ) : (
            tasksData.items.map(task => (
              <div key={task.id} className="worklist-table-row">
                <div className="worklist-table-cell col-client">
                  <span className="cell-client-name">{task.client_name}</span>
                </div>
                <div className="worklist-table-cell col-project">
                  <span className="cell-text">{task.project_name}</span>
                </div>
                <div className="worklist-table-cell col-step">
                  <span className="cell-text">{task.step_name}</span>
                </div>
                <div className="worklist-table-cell col-task">
                  <div className="cell-task-type">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-text">{task.task_type}</span>
                  </div>
                </div>
                <div className="worklist-table-cell col-status">
                  <button
                    className={`status-btn ${task.status === 'Completed' ? 'completed' : 'pending'}`}
                    onClick={() => handleStatusToggle(task)}
                    disabled={updatingTask === task.id}
                  >
                    {task.status === 'Completed' ? (
                      <>
                        Completed
                        <img src={`${import.meta.env.BASE_URL}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} />
                      </>
                    ) : 'Mark as Completed'}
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
                    <input
                      type="checkbox"
                      checked={clientAllSelected}
                      onChange={handleClientAllToggle}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!clientAllSelected && selectedClients.has(client)}
                        onChange={() => handleClientToggle(client)}
                        disabled={clientAllSelected}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{client}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={projectAllSelected}
                      onChange={handleProjectAllToggle}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!projectAllSelected && selectedProjects.has(project)}
                        onChange={() => handleProjectToggle(project)}
                        disabled={projectAllSelected}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{project}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">TASK</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={taskAllSelected}
                      onChange={handleTaskAllToggle}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!taskAllSelected && selectedTaskTypes.has(taskType)}
                        onChange={() => handleTaskTypeToggle(taskType)}
                        disabled={taskAllSelected}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="worklist-pagination">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select className="pagination-select" value={pageSize} onChange={handlePageSizeChange}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <img src={`${import.meta.env.BASE_URL}/icons/svg-125.svg`} alt="prev" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`pagination-btn ${page === p ? 'active' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
          >
            <img src={`${import.meta.env.BASE_URL}/icons/svg-126.svg`} alt="next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="worklist-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}