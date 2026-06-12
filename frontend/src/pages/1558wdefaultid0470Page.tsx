import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, get_task_filters, update_task_status } from '../api-client';
import type { Task, TaskListParams, TaskFiltersResponse, TaskStatus, TaskType } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    page: 1,
    page_size: 10,
    sort_by: 'assigned_at',
    order: 'desc',
  });
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [filterOptions, setFilterOptions] = useState<TaskFiltersResponse | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [selectAllClients, setSelectAllClients] = useState(true);
  const [selectAllProjects, setSelectAllProjects] = useState(true);
  const [selectAllTaskTypes, setSelectAllTaskTypes] = useState(true);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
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
      const response = await get_task_filters();
      setFilterOptions(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);
  useEffect(() => {
    loadTasks(filters);
    loadFilters();
  }, []);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const newFilters = { ...filters, search: value, page: 1 };
      setFilters(newFilters);
      loadTasks(newFilters);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (sortBy: TaskListParams['sort_by']) => {
    const newOrder = filters.sort_by === sortBy && filters.order === 'asc' ? 'desc' : 'asc';
    const newFilters = { ...filters, sort_by: sortBy, order: newOrder as 'asc' | 'desc', page: 1 };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pageSize = Number(e.target.value);
    const newFilters = { ...filters, page_size: pageSize, page: 1 };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      console.error('Failed to update task:', e);
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypeDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const toggleFilterPanel = () => {
    setShowFilterPanel(!showFilterPanel);
  };
  const handleClientToggle = (clientId: string) => {
    const newSelected = new Set(selectedClients);
    if (newSelected.has(clientId)) {
      newSelected.delete(clientId);
    } else {
      newSelected.add(clientId);
    }
    setSelectedClients(newSelected);
    setSelectAllClients(false);
  };
  const handleProjectToggle = (projectId: string) => {
    const newSelected = new Set(selectedProjects);
    if (newSelected.has(projectId)) {
      newSelected.delete(projectId);
    } else {
      newSelected.add(projectId);
    }
    setSelectedProjects(newSelected);
    setSelectAllProjects(false);
  };
  const handleTaskTypeToggle = (taskType: string) => {
    const newSelected = new Set(selectedTaskTypes);
    if (newSelected.has(taskType)) {
      newSelected.delete(taskType);
    } else {
      newSelected.add(taskType);
    }
    setSelectedTaskTypes(newSelected);
    setSelectAllTaskTypes(false);
  };
  const handleSelectAllClients = () => {
    if (selectAllClients) {
      setSelectAllClients(false);
      setSelectedClients(new Set());
    } else {
      setSelectAllClients(true);
      setSelectedClients(new Set());
    }
  };
  const handleSelectAllProjects = () => {
    if (selectAllProjects) {
      setSelectAllProjects(false);
      setSelectedProjects(new Set());
    } else {
      setSelectAllProjects(true);
      setSelectedProjects(new Set());
    }
  };
  const handleSelectAllTaskTypes = () => {
    if (selectAllTaskTypes) {
      setSelectAllTaskTypes(false);
      setSelectedTaskTypes(new Set());
    } else {
      setSelectAllTaskTypes(true);
      setSelectedTaskTypes(new Set());
    }
  };
  const handleClearFilters = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
    setSelectAllClients(true);
    setSelectAllProjects(true);
    setSelectAllTaskTypes(true);
  };
  const handleApplyFilters = () => {
    const clientIds = selectAllClients ? undefined : Array.from(selectedClients);
    const projectIds = selectAllProjects ? undefined : Array.from(selectedProjects);
    const taskTypes = selectAllTaskTypes ? undefined : Array.from(selectedTaskTypes) as TaskType[];
    const newFilters: TaskListParams = {
      ...filters,
      client_id: clientIds,
      project_id: projectIds,
      task_type: taskTypes,
      page: 1,
    };
    setFilters(newFilters);
    loadTasks(newFilters);
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!selectAllClients && selectedClients.size > 0) count++;
    if (!selectAllProjects && selectedProjects.size > 0) count++;
    if (!selectAllTaskTypes && selectedTaskTypes.size > 0) count++;
    return count;
  };
  const startItem = (filters.page! - 1) * filters.page_size! + 1;
  const endItem = Math.min(filters.page! * filters.page_size!, totalItems);
  const activeFilterCount = getActiveFilterCount();
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="filter-btn-container">
          <button className={`filter-btn ${showFilterPanel ? 'active' : ''}`} onClick={toggleFilterPanel}>
            <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          {showFilterPanel && (
            <>
              <div className="filter-overlay" onClick={() => setShowFilterPanel(false)} />
              <div className="filter-panel">
                <div className="filter-panel-header">
                  <span className="filter-panel-title">Filters</span>
                </div>
                <div className="filter-panel-content">
                  <div className="filter-column">
                    <div className="filter-column-title">CLIENT</div>
                    <div className="filter-option" onClick={handleSelectAllClients}>
                      <div className={`filter-checkbox ${selectAllClients ? 'checked' : ''}`}>
                        {selectAllClients && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">All</span>
                    </div>
                    {filterOptions?.clients.map(client => (
                      <div key={client.id} className="filter-option" onClick={() => handleClientToggle(client.id)}>
                        <div className={`filter-checkbox ${!selectAllClients && selectedClients.has(client.id) ? 'checked' : ''}`}>
                          {!selectAllClients && selectedClients.has(client.id) && (
                            <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                              <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <span className="filter-option-label">{client.name}</span>
                      </div>
                    ))}
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">PROJECT</div>
                    <div className="filter-option" onClick={handleSelectAllProjects}>
                      <div className={`filter-checkbox ${selectAllProjects ? 'checked' : ''}`}>
                        {selectAllProjects && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">All</span>
                    </div>
                    {filterOptions?.projects.map(project => (
                      <div key={project.id} className="filter-option" onClick={() => handleProjectToggle(project.id)}>
                        <div className={`filter-checkbox ${!selectAllProjects && selectedProjects.has(project.id) ? 'checked' : ''}`}>
                          {!selectAllProjects && selectedProjects.has(project.id) && (
                            <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                              <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <span className="filter-option-label">{project.name}</span>
                      </div>
                    ))}
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">TASK</div>
                    <div className="filter-option" onClick={handleSelectAllTaskTypes}>
                      <div className={`filter-checkbox ${selectAllTaskTypes ? 'checked' : ''}`}>
                        {selectAllTaskTypes && (
                          <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span className="filter-option-label">All</span>
                    </div>
                    {TASK_TYPE_OPTIONS.map(taskType => (
                      <div key={taskType} className="filter-option" onClick={() => handleTaskTypeToggle(taskType)}>
                        <div className={`filter-checkbox ${!selectAllTaskTypes && selectedTaskTypes.has(taskType) ? 'checked' : ''}`}>
                          {!selectAllTaskTypes && selectedTaskTypes.has(taskType) && (
                            <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                              <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </div>
                        <span className="filter-option-label">{taskType}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-panel-footer">
                  <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                  <button className="filter-apply-btn" onClick={handleApplyFilters}>
                    Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-107.svg`} alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="table-container">
        <div className="table-header">
          <div className="table-header-cell table-header-client" onClick={() => handleSort('client_name')}>
            <span className="table-header-cell-text">Client</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="table-header-cell-icon" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell table-header-project" onClick={() => handleSort('project_name')}>
            <span className="table-header-cell-text">Project</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="table-header-cell-icon" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell table-header-step" onClick={() => handleSort('step_name')}>
            <span className="table-header-cell-text">Step</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="table-header-cell-icon" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell table-header-task" onClick={() => handleSort('task_type')}>
            <span className="table-header-cell-text">Task</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="table-header-cell-icon" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell table-header-status">
            <span className="table-header-cell-text">Status</span>
          </div>
        </div>
        {loading ? (
          <div style={{ padding: 24 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
              <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 0 }} />
            ))}
          </div>
        ) : error ? (
          <div className="error-state">
            <p className="error-text">Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={() => loadTasks(filters)}>Retry</button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</p>
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="table-row">
              <div className="table-cell table-cell-client">
                <span className="client-name">{task.client_name}</span>
              </div>
              <div className="table-cell table-cell-project">
                <span className="project-name">{task.project_name}</span>
              </div>
              <div className="table-cell table-cell-step">
                <span className="step-name">{task.step_name}</span>
              </div>
              <div className="table-cell table-cell-task">
                <div className="task-type">
                  <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                  <span className="task-type-text">{task.task_type}</span>
                </div>
              </div>
              <div className="table-cell table-cell-status">
                <button
                  className={`status-btn ${task.status}`}
                  onClick={() => handleStatusToggle(task)}
                  disabled={updatingTask === task.id}
                >
                  {task.status === 'completed' ? (
                    <>
                      <span>Completed</span>
                      <img src={`${BASE}/icons/svg-114.svg`} alt="Check" style={{ width: 13, height: 13 }} />
                    </>
                  ) : (
                    <span>Mark as Completed</span>
                  )}
                </button>
              </div>
            </div>
          ))
        )}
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
              value={filters.page_size}
              onChange={handlePageSizeChange}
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
            disabled={filters.page === 1}
            onClick={() => handlePageChange(filters.page! - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`pagination-btn ${filters.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              <span className="pagination-number">{page}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={filters.page === totalPages}
            onClick={() => handlePageChange(filters.page! + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </>
  );
}