import React, { useState, useEffect, useCallback } from 'react';
import { get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options, BASE } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, WorklistTaskListResponse, WorklistFilterOptions } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<string[]>([]);

  const fetchFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);

  useEffect(() => {
    fetchFilterOptions();
  }, [fetchFilterOptions]);

  const fetchTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response: WorklistTaskListResponse = await get_worklist_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks({
      search: search || undefined,
      client_id: selectedClients.length > 0 ? selectedClients : undefined,
      project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
      task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
      sort_by: sortBy,
      order: sortOrder,
      page: pagination.page,
      page_size: pagination.page_size
    });
  }, [sortBy, sortOrder, pagination.page, pagination.page_size, selectedClients, selectedProjects, selectedTaskTypes, fetchTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      fetchTasks({
        search: search || undefined,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pagination.page_size
      });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchTasks({
        search: search || undefined,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: pagination.page,
        page_size: pagination.page_size
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, sortOrder, pagination.page, pagination.page_size, selectedClients, selectedProjects, selectedTaskTypes, fetchTasks]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      const updated = await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task reverted to pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
  };

  const handleOpenFilter = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setFilterOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setPagination(prev => ({ ...prev, page: 1 }));
    setFilterOpen(false);
  };

  const handleClearAllFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };

  const toggleTempClient = (id: string) => {
    if (id === 'all') {
      setTempSelectedClients([]);
    } else {
      setTempSelectedClients(prev =>
        prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
      );
    }
  };

  const toggleTempProject = (id: string) => {
    if (id === 'all') {
      setTempSelectedProjects([]);
    } else {
      setTempSelectedProjects(prev =>
        prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
      );
    }
  };

  const toggleTempTaskType = (type: string) => {
    if (type === 'all') {
      setTempSelectedTaskTypes([]);
    } else {
      setTempSelectedTaskTypes(prev =>
        prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
      );
    }
  };

  const getActiveFilterCount = () => {
    return tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskDotClass = (taskType: string) => {
    if (taskType === 'Review') return 'review';
    if (taskType === 'Approval') return 'approval';
    return 'input-required';
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          Unable to load tasks. {error}
          <button onClick={() => fetchTasks({ page: 1, page_size: 10 })}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrap">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={handleOpenFilter} style={{ borderColor: filterOpen ? 'var(--color-secondary)' : undefined }}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="data-table-wrap" style={{ position: 'relative' }}>
        {filterOpen && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-body">
              <div className="filter-group">
                <div className="filter-group-label">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.length === 0}
                      onChange={() => toggleTempClient('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(client.id)}
                        onChange={() => toggleTempClient(client.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <div className="filter-group-label">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.length === 0}
                      onChange={() => toggleTempProject('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(project.id)}
                        onChange={() => toggleTempProject(project.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <div className="filter-group-label">TASK</div>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.length === 0}
                      onChange={() => toggleTempTaskType('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.includes(taskType)}
                        onChange={() => toggleTempTaskType(taskType)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        )}
        <table className="data-table">
          <thead>
            <tr>
              <th className="col-client">
                <div className="th-content" onClick={() => handleSort('client_name')}>
                  Client
                  <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                </div>
              </th>
              <th className="col-project">
                <div className="th-content" onClick={() => handleSort('project_name')}>
                  Project
                  <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                </div>
              </th>
              <th className="col-step">
                <div className="th-content" onClick={() => handleSort('step_name')}>
                  Step
                  <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                </div>
              </th>
              <th className="col-task">
                <div className="th-content" onClick={() => handleSort('task_type')}>
                  Task
                  <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                </div>
              </th>
              <th className="col-status">Status</th>
              <th className="col-action"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <tr key={i}>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '50%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 28, width: 120 }} /></td>
                  <td></td>
                </tr>
              ))
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 60, color: 'var(--color-primary)' }}>
                  No tasks pending.
                </td>
              </tr>
            ) : (
              tasks.map(task => (
                <tr key={task.id}>
                  <td><span className="client-name">{task.client_name}</span></td>
                  <td>{task.project_name}</td>
                  <td>{task.step_name}</td>
                  <td>
                    <div className="task-type-cell">
                      <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                      <span className="task-label">{task.task_type}</span>
                    </div>
                  </td>
                  <td>
                    <button
                      className={`status-btn ${task.status}`}
                      onClick={() => handleStatusToggle(task)}
                      disabled={updatingId === task.id}
                    >
                      {updatingId === task.id ? (
                        'Updating...'
                      ) : task.status === 'completed' ? (
                        <>
                          Completed
                          <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
                        </>
                      ) : (
                        'Mark as Completed'
                      )}
                    </button>
                  </td>
                  <td></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination-bar">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="page-size-select-wrap">
            <span className="pagination-text">Results per page</span>
            <div className="page-size-select">
              <select
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="dropdown-icon" />
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className={`page-btn ${pagination.page === 1 ? 'disabled' : ''}`}
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 3).map(pageNum => (
            <button
              key={pageNum}
              className={`page-btn ${pagination.page === pageNum ? 'active' : ''}`}
              onClick={() => handlePageChange(pageNum)}
            >
              {pageNum}
            </button>
          ))}
          <button
            className={`page-btn ${pagination.page === pagination.total_pages ? 'disabled' : ''}`}
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page === pagination.total_pages}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}