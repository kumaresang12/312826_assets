import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_worklist_tasks, update_worklist_task_status, get_worklist_filters, BASE } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, WorklistFiltersResponse, TaskType } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTaskListParams['sort_by']>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<TaskType[]>([]);

  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilters = useCallback(async () => {
    try {
      const filters = await get_worklist_filters();
      setFilterOptions(filters);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    loadTasks({
      search,
      sort_by: sortBy,
      order: sortOrder,
      page,
      page_size: pageSize,
      client_id: selectedClients.length > 0 ? selectedClients : undefined,
      project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
      task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
    });
  }, [sortBy, sortOrder, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes, loadTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadTasks({
        search,
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pageSize,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
      });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({
        search,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, sortOrder, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes, loadTasks]);

  const handleSort = (column: WorklistTaskListParams['sort_by']) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (taskId: string, currentStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    const newStatus: TaskStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    try {
      const updated = await update_worklist_task_status(taskId, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: updated.status, completed_at: updated.completed_at } : t));
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task reverted to pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleOpenFilter = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setIsFilterOpen(true);
  };

  const handleApplyFilter = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setPage(1);
    setIsFilterOpen(false);
  };

  const handleClearAllFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };

  const toggleTempClient = (clientId: string) => {
    setTempSelectedClients(prev =>
      prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
    );
  };

  const toggleTempProject = (projectId: string) => {
    setTempSelectedProjects(prev =>
      prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
    );
  };

  const toggleTempTaskType = (taskType: TaskType) => {
    setTempSelectedTaskTypes(prev =>
      prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
    );
  };

  const isAllClientsSelected = tempSelectedClients.length === 0;
  const isAllProjectsSelected = tempSelectedProjects.length === 0;
  const isAllTaskTypesSelected = tempSelectedTaskTypes.length === 0;

  const toggleAllClients = () => {
    if (isAllClientsSelected && filterOptions) {
      setTempSelectedClients(filterOptions.clients.map(c => c.id));
    } else {
      setTempSelectedClients([]);
    }
  };

  const toggleAllProjects = () => {
    if (isAllProjectsSelected && filterOptions) {
      setTempSelectedProjects(filterOptions.projects.map(p => p.id));
    } else {
      setTempSelectedProjects([]);
    }
  };

  const toggleAllTaskTypes = () => {
    if (isAllTaskTypesSelected && filterOptions) {
      setTempSelectedTaskTypes(filterOptions.task_types.map(t => t.value));
    } else {
      setTempSelectedTaskTypes([]);
    }
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (tempSelectedClients.length > 0) count += tempSelectedClients.length;
    if (tempSelectedProjects.length > 0) count += tempSelectedProjects.length;
    if (tempSelectedTaskTypes.length > 0) count += tempSelectedTaskTypes.length;
    return count;
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      {error && (
        <div className="error-banner">
          <span className="error-banner-text">Unable to load tasks. {error}</span>
          <button className="error-banner-btn" onClick={() => loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize })}>Retry</button>
        </div>
      )}
      <div className="worklist-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" title="Filters" onClick={handleOpenFilter}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className="view-toggle-btn active"
            title="List view"
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn"
            onClick={() => navigate('/worklist/grouped')}
            title="Grouped view"
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped" />
          </button>
        </div>
      </div>
      <div className="worklist-table-container">
        <div className="worklist-table-header">
          <div className="worklist-table-header-row">
            <button className="worklist-table-header-cell col-client" onClick={() => handleSort('client_name')}>
              <span className="worklist-table-header-text">Client</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="" className="worklist-table-header-sort" />
            </button>
            <button className="worklist-table-header-cell col-project" onClick={() => handleSort('project_name')}>
              <span className="worklist-table-header-text">Project</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="" className="worklist-table-header-sort" />
            </button>
            <button className="worklist-table-header-cell col-step" onClick={() => handleSort('step_name')}>
              <span className="worklist-table-header-text">Step</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="" className="worklist-table-header-sort" />
            </button>
            <button className="worklist-table-header-cell col-task" onClick={() => handleSort('task_type')}>
              <span className="worklist-table-header-text">Task</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="" className="worklist-table-header-sort" />
            </button>
            <div className="worklist-table-header-cell col-status">
              <span className="worklist-table-header-text">Status</span>
            </div>
          </div>
        </div>
        <div className="worklist-table-body">
          {loading ? (
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
              <div key={i} className="worklist-table-row">
                <div className="worklist-table-cell col-client"><div className="skeleton-cell" style={{ width: 80 }} /></div>
                <div className="worklist-table-cell col-project"><div className="skeleton-cell" style={{ width: 150 }} /></div>
                <div className="worklist-table-cell col-step"><div className="skeleton-cell" style={{ width: 120 }} /></div>
                <div className="worklist-table-cell col-task"><div className="skeleton-cell" style={{ width: 100 }} /></div>
                <div className="worklist-table-cell col-status"><div className="skeleton-cell" style={{ width: 120 }} /></div>
              </div>
            ))
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-text">No tasks found.</span>
            </div>
          ) : (
            tasks.map(task => (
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
                  <span className={`task-type-indicator ${getTaskTypeClass(task.task_type)}`} />
                  <span className="task-type-text">{task.task_type}</span>
                </div>
                <div className="worklist-table-cell col-status">
                  {task.status === 'pending' ? (
                    <button
                      className="status-btn pending"
                      onClick={() => handleStatusToggle(task.id, task.status)}
                      disabled={updatingTaskId === task.id}
                    >
                      {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                    </button>
                  ) : (
                    <button
                      className="status-btn completed"
                      onClick={() => handleStatusToggle(task.id, task.status)}
                      disabled={updatingTaskId === task.id}
                    >
                      {updatingTaskId === task.id ? 'Updating...' : (
                        <>
                          Completed
                          <img src={`${BASE}/icons/svg-114.svg`} alt="" className="status-btn-icon" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      <div className="worklist-pagination">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pageSize}
              onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={page <= 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                onClick={() => setPage(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            disabled={page >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {isFilterOpen && (
        <div className="filter-overlay" onClick={() => setIsFilterOpen(false)}>
          <div className="filter-panel" onClick={e => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllClientsSelected}
                      onChange={toggleAllClients}
                    />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(client.id)}
                        onChange={() => toggleTempClient(client.id)}
                      />
                      <span className="filter-checkbox-text">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllProjectsSelected}
                      onChange={toggleAllProjects}
                    />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(project.id)}
                        onChange={() => toggleTempProject(project.id)}
                      />
                      <span className="filter-checkbox-text">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllTaskTypesSelected}
                      onChange={toggleAllTaskTypes}
                    />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType.value} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.includes(taskType.value)}
                        onChange={() => toggleTempTaskType(taskType.value)}
                      />
                      <span className="filter-checkbox-text">{taskType.value}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilter}>
                Apply{getActiveFilterCount() > 0 ? `(${getActiveFilterCount()})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}