import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, FilterOptionsResponse } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTaskListParams['sort_by']>('assigned_at');
  const [order, setOrder] = useState<WorklistTaskListParams['order']>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [view, setView] = useState<'table' | 'tree'>('table');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [appliedFilters, setAppliedFilters] = useState<{
    clients: Set<string>;
    projects: Set<string>;
    taskTypes: Set<string>;
  }>({ clients: new Set(), projects: new Set(), taskTypes: new Set() });

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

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

  useEffect(() => {
    const params: WorklistTaskListParams = {
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize,
      view
    };
    if (appliedFilters.clients.size === 1) {
      params.client_id = Array.from(appliedFilters.clients)[0];
    }
    if (appliedFilters.projects.size === 1) {
      params.project_id = Array.from(appliedFilters.projects)[0];
    }
    if (appliedFilters.taskTypes.size === 1) {
      params.task_type = Array.from(appliedFilters.taskTypes)[0] as WorklistTaskListParams['task_type'];
    }
    loadTasks(params);
  }, [sortBy, order, page, pageSize, view, appliedFilters, loadTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: WorklistTaskListParams = {
        search,
        sort_by: sortBy,
        order,
        page: 1,
        page_size: pageSize,
        view
      };
      if (appliedFilters.clients.size === 1) {
        params.client_id = Array.from(appliedFilters.clients)[0];
      }
      if (appliedFilters.projects.size === 1) {
        params.project_id = Array.from(appliedFilters.projects)[0];
      }
      if (appliedFilters.taskTypes.size === 1) {
        params.task_type = Array.from(appliedFilters.taskTypes)[0] as WorklistTaskListParams['task_type'];
      }
      loadTasks(params);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (key: string) => {
    const validKeys = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'];
    if (!validKeys.includes(key)) return;
    if (sortBy === key) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key as WorklistTaskListParams['sort_by']);
      setOrder('asc');
    }
  };

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingTaskId(taskId);
    try {
      await update_worklist_task_status(taskId, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskTypeDotClass = (taskType: string) => {
    if (taskType === 'Review') return 'review';
    if (taskType === 'Approval') return 'approval';
    return 'input-required';
  };

  const toggleFilterPanel = () => {
    if (!showFilterPanel) {
      setSelectedClients(new Set(appliedFilters.clients));
      setSelectedProjects(new Set(appliedFilters.projects));
      setSelectedTaskTypes(new Set(appliedFilters.taskTypes));
    }
    setShowFilterPanel(!showFilterPanel);
  };

  const handleClientToggle = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (clientId === 'all') {
        return new Set();
      }
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const handleProjectToggle = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectId === 'all') {
        return new Set();
      }
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const handleTaskTypeToggle = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'all') {
        return new Set();
      }
      if (next.has(taskType)) {
        next.delete(taskType);
      } else {
        next.add(taskType);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };

  const handleApplyFilters = () => {
    setAppliedFilters({
      clients: new Set(selectedClients),
      projects: new Set(selectedProjects),
      taskTypes: new Set(selectedTaskTypes)
    });
    setPage(1);
    setShowFilterPanel(false);
  };

  const getActiveFilterCount = () => {
    return selectedClients.size + selectedProjects.size + selectedTaskTypes.size;
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="toolbar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="toolbar-btn toolbar-btn-filter" onClick={toggleFilterPanel}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className={`view-toggle-btn${view === 'table' ? ' active' : ''}`} onClick={() => setView('table')}>
              <img src={`${BASE}/icons/svg-107.svg`} alt="table view" />
            </button>
            <div className="view-toggle-divider" />
            <button className={`view-toggle-btn${view === 'tree' ? ' active' : ''}`} onClick={() => setView('tree')}>
              <img src={`${BASE}/icons/svg-108.svg`} alt="tree view" />
            </button>
          </div>
        </div>
        {error && <div className="error-message">{error}</div>}
        <div className="worklist-content-wrapper">
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <div className="sortable-header" onClick={() => handleSort('client_name')}>
                      Client
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="sortable-header" onClick={() => handleSort('project_name')}>
                      Project
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="sortable-header" onClick={() => handleSort('step_name')}>
                      Step
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="sortable-header" onClick={() => handleSort('task_type')}>
                      Task
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                    </div>
                  </th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 150, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 130, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 100, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 120, height: 28 }} /></td>
                      <td></td>
                    </tr>
                  ))
                ) : tasks.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">
                        <p className="empty-state-text">No tasks found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr key={task.id}>
                      <td className="cell-client">{task.client_name}</td>
                      <td>{task.project_name}</td>
                      <td>{task.step_name}</td>
                      <td>
                        <div className="task-status">
                          <span className={`task-status-dot ${getTaskTypeDotClass(task.task_type)}`} />
                          <span className="task-status-text">{task.task_type}</span>
                        </div>
                      </td>
                      <td>
                        {task.status === 'completed' ? (
                          <button
                            className="status-btn completed"
                            onClick={() => handleStatusUpdate(task.id, 'pending')}
                            disabled={updatingTaskId === task.id}
                          >
                            Completed
                            <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                          </button>
                        ) : (
                          <button
                            className="status-btn pending"
                            onClick={() => handleStatusUpdate(task.id, 'completed')}
                            disabled={updatingTaskId === task.id}
                          >
                            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                          </button>
                        )}
                      </td>
                      <td></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {showFilterPanel && (
            <div className="filter-panel-overlay" onClick={() => setShowFilterPanel(false)}>
              <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
                <div className="filter-panel-header">
                  <span className="filter-panel-title">Filters</span>
                </div>
                <div className="filter-panel-content">
                  <div className="filter-section">
                    <span className="filter-section-label">CLIENT</span>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input
                          type="checkbox"
                          checked={selectedClients.size === 0}
                          onChange={() => handleClientToggle('all')}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-option-text">All</span>
                      </label>
                      {filterOptions?.clients.map(client => (
                        <label key={client.id} className="filter-option">
                          <input
                            type="checkbox"
                            checked={selectedClients.has(client.id)}
                            onChange={() => handleClientToggle(client.id)}
                          />
                          <span className="filter-checkbox-custom" />
                          <span className="filter-option-text">{client.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-section">
                    <span className="filter-section-label">PROJECT</span>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input
                          type="checkbox"
                          checked={selectedProjects.size === 0}
                          onChange={() => handleProjectToggle('all')}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-option-text">All</span>
                      </label>
                      {filterOptions?.projects.map(project => (
                        <label key={project.id} className="filter-option">
                          <input
                            type="checkbox"
                            checked={selectedProjects.has(project.id)}
                            onChange={() => handleProjectToggle(project.id)}
                          />
                          <span className="filter-checkbox-custom" />
                          <span className="filter-option-text">{project.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-section">
                    <span className="filter-section-label">TASK</span>
                    <div className="filter-options">
                      <label className="filter-option">
                        <input
                          type="checkbox"
                          checked={selectedTaskTypes.size === 0}
                          onChange={() => handleTaskTypeToggle('all')}
                        />
                        <span className="filter-checkbox-custom" />
                        <span className="filter-option-text">All</span>
                      </label>
                      {filterOptions?.task_types.map(taskType => (
                        <label key={taskType} className="filter-option">
                          <input
                            type="checkbox"
                            checked={selectedTaskTypes.has(taskType)}
                            onChange={() => handleTaskTypeToggle(taskType)}
                          />
                          <span className="filter-checkbox-custom" />
                          <span className="filter-option-text">{taskType}</span>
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
            </div>
          )}
        </div>
        <div className="pagination-wrapper">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startItem}–{endItem} of {totalItems} results
            </span>
            <div className="pagination-per-page">
              <span className="pagination-text">Results per page</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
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
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
            </button>
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  className={`pagination-btn${page === pageNum ? ' active' : ''}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              className="pagination-btn"
              disabled={page === totalPages || totalPages === 0}
              onClick={() => setPage(page + 1)}
            >
              <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
            </button>
          </div>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}