import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistTasksParams, TaskStatus, WorklistFilterOptions, TaskType } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTasksParams['sort_by']>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{
    client_id?: string[];
    project_id?: string[];
    task_type?: TaskType[];
  }>({});

  const loadTasks = useCallback(async (params: WorklistTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks(params);
      setTasks(response.tasks);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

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

  useEffect(() => {
    loadTasks({
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize,
      ...appliedFilters
    });
  }, [sortBy, order, page, pageSize, appliedFilters, loadTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadTasks({
        search,
        sort_by: sortBy,
        order,
        page: 1,
        page_size: pageSize,
        ...appliedFilters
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
        order,
        page,
        page_size: pageSize,
        ...appliedFilters
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, order, page, pageSize, appliedFilters, loadTasks]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key as WorklistTasksParams['sort_by']);
      setOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTaskId(task.id);
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const handleOpenFilter = () => {
    setSelectedClients(appliedFilters.client_id || []);
    setSelectedProjects(appliedFilters.project_id || []);
    setSelectedTaskTypes(appliedFilters.task_type || []);
    setIsFilterOpen(true);
  };

  const handleCloseFilter = () => {
    setIsFilterOpen(false);
  };

  const toggleClientFilter = (clientId: string) => {
    if (clientId === 'all') {
      setSelectedClients([]);
    } else {
      setSelectedClients(prev =>
        prev.includes(clientId)
          ? prev.filter(id => id !== clientId)
          : [...prev, clientId]
      );
    }
  };

  const toggleProjectFilter = (projectId: string) => {
    if (projectId === 'all') {
      setSelectedProjects([]);
    } else {
      setSelectedProjects(prev =>
        prev.includes(projectId)
          ? prev.filter(id => id !== projectId)
          : [...prev, projectId]
      );
    }
  };

  const toggleTaskTypeFilter = (taskType: TaskType | 'all') => {
    if (taskType === 'all') {
      setSelectedTaskTypes([]);
    } else {
      setSelectedTaskTypes(prev =>
        prev.includes(taskType)
          ? prev.filter(t => t !== taskType)
          : [...prev, taskType]
      );
    }
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };

  const handleApplyFilters = () => {
    const newFilters: typeof appliedFilters = {};
    if (selectedClients.length > 0) {
      newFilters.client_id = selectedClients;
    }
    if (selectedProjects.length > 0) {
      newFilters.project_id = selectedProjects;
    }
    if (selectedTaskTypes.length > 0) {
      newFilters.task_type = selectedTaskTypes;
    }
    setAppliedFilters(newFilters);
    setPage(1);
    setIsFilterOpen(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (selectedClients.length > 0) count++;
    if (selectedProjects.length > 0) count++;
    if (selectedTaskTypes.length > 0) count++;
    return count;
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (error) {
    return (
      <div className="page-container">
        <div className="page-content">
          <div className="error-state">
            <span className="error-text">{error}</span>
            <button className="retry-btn" onClick={() => loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize, ...appliedFilters })}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="page-toolbar">
          <div className="search-input">
            <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-input-icon" />
            <input
              type="text"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={handleOpenFilter}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/svg-107.svg`} alt="list view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
              <img src={`${BASE}/icons/svg-108.svg`} alt="grouped view" />
            </button>
          </div>
        </div>
        {isFilterOpen && (
          <>
            <div className="filter-drawer-overlay" onClick={handleCloseFilter} />
            <div className="filter-drawer">
              <div className="filter-drawer-header">
                <span className="filter-drawer-title">Filters</span>
              </div>
              <div className="filter-drawer-content">
                <div className="filter-section">
                  <div className="filter-section-title">CLIENT</div>
                  <div
                    className="filter-option"
                    onClick={() => toggleClientFilter('all')}
                  >
                    <div className={`filter-checkbox ${selectedClients.length === 0 ? 'checked' : ''}`}>
                      {selectedClients.length === 0 && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  {filterOptions?.clients.map(client => (
                    <div
                      key={client.id}
                      className="filter-option"
                      onClick={() => toggleClientFilter(client.id)}
                    >
                      <div className={`filter-checkbox ${selectedClients.includes(client.id) ? 'checked' : ''}`}>
                        {selectedClients.includes(client.id) && (
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">{client.name}</span>
                    </div>
                  ))}
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">PROJECT</div>
                  <div
                    className="filter-option"
                    onClick={() => toggleProjectFilter('all')}
                  >
                    <div className={`filter-checkbox ${selectedProjects.length === 0 ? 'checked' : ''}`}>
                      {selectedProjects.length === 0 && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  {filterOptions?.projects.map(project => (
                    <div
                      key={project.id}
                      className="filter-option"
                      onClick={() => toggleProjectFilter(project.id)}
                    >
                      <div className={`filter-checkbox ${selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                        {selectedProjects.includes(project.id) && (
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">{project.name}</span>
                    </div>
                  ))}
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">TASK</div>
                  <div
                    className="filter-option"
                    onClick={() => toggleTaskTypeFilter('all')}
                  >
                    <div className={`filter-checkbox ${selectedTaskTypes.length === 0 ? 'checked' : ''}`}>
                      {selectedTaskTypes.length === 0 && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  <div
                    className="filter-option"
                    onClick={() => toggleTaskTypeFilter('review')}
                  >
                    <div className={`filter-checkbox ${selectedTaskTypes.includes('review') ? 'checked' : ''}`}>
                      {selectedTaskTypes.includes('review') && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">Review</span>
                  </div>
                  <div
                    className="filter-option"
                    onClick={() => toggleTaskTypeFilter('approval')}
                  >
                    <div className={`filter-checkbox ${selectedTaskTypes.includes('approval') ? 'checked' : ''}`}>
                      {selectedTaskTypes.includes('approval') && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">Approval</span>
                  </div>
                  <div
                    className="filter-option"
                    onClick={() => toggleTaskTypeFilter('input_required')}
                  >
                    <div className={`filter-checkbox ${selectedTaskTypes.includes('input_required') ? 'checked' : ''}`}>
                      {selectedTaskTypes.includes('input_required') && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-option-label">Input Required</span>
                  </div>
                </div>
              </div>
              <div className="filter-drawer-footer">
                <button className="filter-clear-btn" onClick={handleClearFilters}>
                  Clear All
                </button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>
                  Apply({getActiveFilterCount()})
                </button>
              </div>
            </div>
          </>
        )}
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <div className="th-content" onClick={() => handleSort('client_name')}>
                    <span>Client</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                  </div>
                </th>
                <th>
                  <div className="th-content" onClick={() => handleSort('project_name')}>
                    <span>Project</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                  </div>
                </th>
                <th>
                  <div className="th-content" onClick={() => handleSort('step_name')}>
                    <span>Step</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                  </div>
                </th>
                <th>
                  <div className="th-content" onClick={() => handleSort('task_type')}>
                    <span>Task</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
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
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 28, width: 120 }} /></td>
                    <td></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <span className="empty-state-text">No tasks found.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td><span className="cell-client">{task.client_name}</span></td>
                    <td><span className="cell-text">{task.project_name}</span></td>
                    <td><span className="cell-text">{task.step_name}</span></td>
                    <td>
                      <div className="cell-task">
                        <span className={`task-indicator ${task.task_type}`} />
                        <span className="task-label">{formatTaskType(task.task_type)}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        className={`status-btn ${task.status}`}
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTaskId === task.id}
                      >
                        {task.status === 'completed' ? (
                          <>
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-114.svg`} alt="check" className="status-btn-icon" />
                          </>
                        ) : (
                          updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'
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
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startItem}–{endItem} of {totalItems} results
            </span>
            <div className="pagination-per-page">
              <span className="pagination-text">Results per page</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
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
              className="pagination-btn"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
            </button>
            {[...Array(Math.min(totalPages, 3))].map((_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                  onClick={() => setPage(pageNum)}
                >
                  <span className="pagination-btn-text">{pageNum}</span>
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
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}