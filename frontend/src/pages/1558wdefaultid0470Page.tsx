import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_worklist_tasks, get_worklist_filters, complete_task, BASE } from '../api-client';
import type { WorklistTask, WorklistTasksParams, WorklistFiltersResponse, FilterOption } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTasksParams['sort_by']>('client_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<{ clients: string[]; projects: string[]; taskTypes: string[] }>({ clients: [], projects: [], taskTypes: [] });
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = useCallback(async (params: WorklistTasksParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks({
        search: params.search || undefined,
        client_id: params.client_id?.length ? params.client_id : undefined,
        project_id: params.project_id?.length ? params.project_id : undefined,
        task_type: params.task_type?.length ? params.task_type as ('Review' | 'Approval' | 'Input Required')[] : undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || sortOrder,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder, pagination.page, pagination.page_size]);

  const loadFilters = useCallback(async () => {
    try {
      const res = await get_worklist_filters();
      setFilters(res);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadTasks({
      search,
      client_id: appliedFilters.clients,
      project_id: appliedFilters.projects,
      task_type: appliedFilters.taskTypes as ('Review' | 'Approval' | 'Input Required')[],
      sort_by: sortBy,
      order: sortOrder,
      page: pagination.page,
      page_size: pagination.page_size,
    });
  }, [sortBy, sortOrder, pagination.page, pagination.page_size, appliedFilters]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({
        search: value,
        client_id: appliedFilters.clients,
        project_id: appliedFilters.projects,
        task_type: appliedFilters.taskTypes as ('Review' | 'Approval' | 'Input Required')[],
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pagination.page_size,
      });
      setPagination(prev => ({ ...prev, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: WorklistTasksParams['sort_by']) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const handlePageSizeChange = (size: number) => {
    setPagination(prev => ({ ...prev, page_size: size, page: 1 }));
  };

  const handleCompleteTask = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: 'Completed' as const } : t));
      setToast({ message: 'Task marked as completed', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setCompletingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openFilterPanel = () => {
    setSelectedClients(appliedFilters.clients);
    setSelectedProjects(appliedFilters.projects);
    setSelectedTaskTypes(appliedFilters.taskTypes);
    setIsFilterOpen(true);
  };

  const handleClientToggle = (id: string) => {
    setSelectedClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const handleProjectToggle = (id: string) => {
    setSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };

  const handleTaskTypeToggle = (type: string) => {
    setSelectedTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const handleSelectAllClients = () => {
    if (filters) {
      if (selectedClients.length === filters.clients.length) {
        setSelectedClients([]);
      } else {
        setSelectedClients(filters.clients.map(c => c.id));
      }
    }
  };

  const handleSelectAllProjects = () => {
    if (filters) {
      if (selectedProjects.length === filters.projects.length) {
        setSelectedProjects([]);
      } else {
        setSelectedProjects(filters.projects.map(p => p.id));
      }
    }
  };

  const handleSelectAllTaskTypes = () => {
    if (filters) {
      if (selectedTaskTypes.length === filters.task_types.length) {
        setSelectedTaskTypes([]);
      } else {
        setSelectedTaskTypes([...filters.task_types]);
      }
    }
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ clients: selectedClients, projects: selectedProjects, taskTypes: selectedTaskTypes });
    setPagination(prev => ({ ...prev, page: 1 }));
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };

  const getTaskIndicatorClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const getActiveFilterCount = () => {
    return selectedClients.length + selectedProjects.length + selectedTaskTypes.length;
  };

  const navigateToGroupedView = () => {
    navigate('/worklist/grouped');
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div className="page-container">
      <div className="page-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>

        <div className="search-bar">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-48.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={openFilterPanel} style={{ borderColor: 'var(--color-secondary)' }}>
            <img src={`${BASE}/icons/svg-49.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/svg-97.svg`} alt="Table view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn" onClick={navigateToGroupedView}>
              <img src={`${BASE}/icons/svg-98.svg`} alt="Grouped view" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner" />
        ) : error ? (
          <div className="empty-state">
            <span className="empty-state-text">{error}</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        ) : (
          <>
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>
                      <div className="th-sortable" onClick={() => handleSort('client_name')}>
                        <span>Client</span>
                        <img src={`${BASE}/icons/svg-51.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
                      </div>
                    </th>
                    <th>
                      <div className="th-sortable" onClick={() => handleSort('project_name')}>
                        <span>Project</span>
                        <img src={`${BASE}/icons/svg-51.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
                      </div>
                    </th>
                    <th>
                      <div className="th-sortable" onClick={() => handleSort('step_name')}>
                        <span>Step</span>
                        <img src={`${BASE}/icons/svg-51.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
                      </div>
                    </th>
                    <th>
                      <div className="th-sortable" onClick={() => handleSort('task_name')}>
                        <span>Task</span>
                        <img src={`${BASE}/icons/svg-51.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
                      </div>
                    </th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.task_id}>
                      <td className="cell-client">{task.client_name}</td>
                      <td>{task.project_name}</td>
                      <td>{task.step_name}</td>
                      <td>
                        <div className="cell-task">
                          <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                          <span>{task.task_type}</span>
                        </div>
                      </td>
                      <td className="cell-status">
                        {task.status === 'Completed' ? (
                          <span className="btn-completed">
                            Completed
                            <img src={`${BASE}/icons/svg-56.svg`} alt="Check" />
                          </span>
                        ) : (
                          <button
                            className="btn-mark-completed"
                            onClick={() => handleCompleteTask(task.task_id)}
                            disabled={completingTask === task.task_id}
                          >
                            {completingTask === task.task_id ? 'Completing…' : 'Mark as Completed'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-wrapper">
              <div className="pagination-info">
                <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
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
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  <img src={`${BASE}/icons/svg-67.svg`} alt="Previous" />
                </button>
                {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-page ${page === pagination.page ? 'active' : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.total_pages}
                >
                  <img src={`${BASE}/icons/svg-68.svg`} alt="Next" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>

      {isFilterOpen && (
        <>
          <div className="filter-overlay" onClick={() => setIsFilterOpen(false)} />
          <div className="filter-panel-dropdown">
            <div className="filter-panel-dropdown-header">
              <span className="filter-panel-dropdown-title">Filters</span>
            </div>
            <div className="filter-panel-dropdown-body">
              {filters && (
                <div className="filter-columns">
                  <div className="filter-column">
                    <div className="filter-column-title">CLIENT</div>
                    <div className="filter-checkbox-list">
                      <div className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id="client-all"
                          checked={filters.clients.length > 0 && selectedClients.length === filters.clients.length}
                          onChange={handleSelectAllClients}
                        />
                        <label htmlFor="client-all">All</label>
                      </div>
                      {filters.clients.map((client: FilterOption) => (
                        <div key={client.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`client-${client.id}`}
                            checked={selectedClients.includes(client.id)}
                            onChange={() => handleClientToggle(client.id)}
                          />
                          <label htmlFor={`client-${client.id}`}>{client.name}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">PROJECT</div>
                    <div className="filter-checkbox-list">
                      <div className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id="project-all"
                          checked={filters.projects.length > 0 && selectedProjects.length === filters.projects.length}
                          onChange={handleSelectAllProjects}
                        />
                        <label htmlFor="project-all">All</label>
                      </div>
                      {filters.projects.map((project: FilterOption) => (
                        <div key={project.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`project-${project.id}`}
                            checked={selectedProjects.includes(project.id)}
                            onChange={() => handleProjectToggle(project.id)}
                          />
                          <label htmlFor={`project-${project.id}`}>{project.name}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">TASK</div>
                    <div className="filter-checkbox-list">
                      <div className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id="task-all"
                          checked={filters.task_types.length > 0 && selectedTaskTypes.length === filters.task_types.length}
                          onChange={handleSelectAllTaskTypes}
                        />
                        <label htmlFor="task-all">All</label>
                      </div>
                      {filters.task_types.map((type: string) => (
                        <div key={type} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            id={`tasktype-${type}`}
                            checked={selectedTaskTypes.includes(type)}
                            onChange={() => handleTaskTypeToggle(type)}
                          />
                          <label htmlFor={`tasktype-${type}`}>{type}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="filter-panel-dropdown-footer">
              <button className="filter-clear-link" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}