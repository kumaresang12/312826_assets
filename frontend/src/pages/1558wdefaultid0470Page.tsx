import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, complete_task, get_filter_options } from '../api-client';
import type { Task, TaskListParams, PaginationMeta, FilterOptions } from '../types';
type SortField = 'title' | 'status' | 'due_date' | 'priority' | 'created_at';
type SortOrder = 'asc' | 'desc';
interface FilterState {
  clients: string[];
  projects: string[];
  statuses: string[];
}
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [completing, setCompleting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [filters, setFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ clients: [], projects: [], statuses: [] });
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error(e);
    }
  }, []);
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadTasks({ page: 1, page_size: pagination.page_size, sort_by: sortBy, order: sortOrder });
  }, []);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({
        search: value,
        page: 1,
        page_size: pagination.page_size,
        sort_by: sortBy,
        order: sortOrder,
        client_id: filters.clients.length === 1 ? filters.clients[0] : undefined,
        project_id: filters.projects.length === 1 ? filters.projects[0] : undefined,
        status: filters.statuses.length === 1 ? filters.statuses[0] : undefined,
      });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: SortField) => {
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setSortOrder(newOrder);
    loadTasks({
      search,
      page: pagination.page,
      page_size: pagination.page_size,
      sort_by: field,
      order: newOrder,
      client_id: filters.clients.length === 1 ? filters.clients[0] : undefined,
      project_id: filters.projects.length === 1 ? filters.projects[0] : undefined,
      status: filters.statuses.length === 1 ? filters.statuses[0] : undefined,
    });
  };
  const handlePageChange = (page: number) => {
    loadTasks({
      search,
      page,
      page_size: pagination.page_size,
      sort_by: sortBy,
      order: sortOrder,
      client_id: filters.clients.length === 1 ? filters.clients[0] : undefined,
      project_id: filters.projects.length === 1 ? filters.projects[0] : undefined,
      status: filters.statuses.length === 1 ? filters.statuses[0] : undefined,
    });
  };
  const handlePageSizeChange = (size: number) => {
    loadTasks({
      search,
      page: 1,
      page_size: size,
      sort_by: sortBy,
      order: sortOrder,
      client_id: filters.clients.length === 1 ? filters.clients[0] : undefined,
      project_id: filters.projects.length === 1 ? filters.projects[0] : undefined,
      status: filters.statuses.length === 1 ? filters.statuses[0] : undefined,
    });
  };
  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      setToast({ message: 'Task marked as completed' });
    } catch (e) {
      setToast({ message: (e as Error).message, error: true });
    } finally {
      setCompleting(null);
    }
  };
  const openFilterPanel = () => {
    setPendingFilters({ ...filters });
    setFilterOpen(true);
  };
  const closeFilterPanel = () => {
    setFilterOpen(false);
  };
  const togglePendingFilter = (group: keyof FilterState, value: string) => {
    setPendingFilters(prev => {
      const current = prev[group];
      if (current.includes(value)) {
        return { ...prev, [group]: current.filter(v => v !== value) };
      } else {
        return { ...prev, [group]: [...current, value] };
      }
    });
  };
  const toggleAllInGroup = (group: keyof FilterState, allValues: string[]) => {
    setPendingFilters(prev => {
      const current = prev[group];
      if (current.length === allValues.length) {
        return { ...prev, [group]: [] };
      } else {
        return { ...prev, [group]: [...allValues] };
      }
    });
  };
  const clearAllFilters = () => {
    setPendingFilters({ clients: [], projects: [], statuses: [] });
  };
  const applyFilters = () => {
    setFilters(pendingFilters);
    setFilterOpen(false);
    loadTasks({
      search,
      page: 1,
      page_size: pagination.page_size,
      sort_by: sortBy,
      order: sortOrder,
      client_id: pendingFilters.clients.length === 1 ? pendingFilters.clients[0] : undefined,
      project_id: pendingFilters.projects.length === 1 ? pendingFilters.projects[0] : undefined,
      status: pendingFilters.statuses.length === 1 ? pendingFilters.statuses[0] : undefined,
    });
  };
  const activeFilterCount = filters.clients.length + filters.projects.length + filters.statuses.length;
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const clientOptions = filterOptions?.clients || [];
  const projectOptions = filterOptions?.projects || [];
  const statusOptions = filterOptions?.statuses || ['review', 'approval', 'input_required'];
  return (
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
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-panel-wrapper">
          <button className="toolbar-btn" onClick={openFilterPanel}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          {filterOpen && (
            <>
              <div className="filter-backdrop" onClick={closeFilterPanel} />
              <div className="filter-panel-overlay">
                <div className="filter-panel">
                  <div className="filter-panel-header">
                    <span className="filter-panel-title">Filters</span>
                  </div>
                  <div className="filter-panel-content">
                    <div className="filter-group">
                      <div className="filter-group-title">CLIENT</div>
                      <div className="filter-options">
                        <label className="filter-option" onClick={() => toggleAllInGroup('clients', clientOptions.map(c => c.id))}>
                          <div className={`filter-checkbox ${pendingFilters.clients.length === clientOptions.length && clientOptions.length > 0 ? 'checked' : ''}`}>
                            {pendingFilters.clients.length === clientOptions.length && clientOptions.length > 0 && (
                              <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                          <span className="filter-option-label">All</span>
                        </label>
                        {clientOptions.map(client => (
                          <label key={client.id} className="filter-option" onClick={() => togglePendingFilter('clients', client.id)}>
                            <div className={`filter-checkbox ${pendingFilters.clients.includes(client.id) ? 'checked' : ''}`}>
                              {pendingFilters.clients.includes(client.id) && (
                                <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </div>
                            <span className="filter-option-label">{client.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="filter-group">
                      <div className="filter-group-title">PROJECT</div>
                      <div className="filter-options">
                        <label className="filter-option" onClick={() => toggleAllInGroup('projects', projectOptions.map(p => p.id))}>
                          <div className={`filter-checkbox ${pendingFilters.projects.length === projectOptions.length && projectOptions.length > 0 ? 'checked' : ''}`}>
                            {pendingFilters.projects.length === projectOptions.length && projectOptions.length > 0 && (
                              <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                          <span className="filter-option-label">All</span>
                        </label>
                        {projectOptions.map(project => (
                          <label key={project.id} className="filter-option" onClick={() => togglePendingFilter('projects', project.id)}>
                            <div className={`filter-checkbox ${pendingFilters.projects.includes(project.id) ? 'checked' : ''}`}>
                              {pendingFilters.projects.includes(project.id) && (
                                <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </div>
                            <span className="filter-option-label">{project.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="filter-group">
                      <div className="filter-group-title">TASK</div>
                      <div className="filter-options">
                        <label className="filter-option" onClick={() => toggleAllInGroup('statuses', statusOptions)}>
                          <div className={`filter-checkbox ${pendingFilters.statuses.length === statusOptions.length && statusOptions.length > 0 ? 'checked' : ''}`}>
                            {pendingFilters.statuses.length === statusOptions.length && statusOptions.length > 0 && (
                              <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                          <span className="filter-option-label">All</span>
                        </label>
                        {statusOptions.map(status => (
                          <label key={status} className="filter-option" onClick={() => togglePendingFilter('statuses', status)}>
                            <div className={`filter-checkbox ${pendingFilters.statuses.includes(status) ? 'checked' : ''}`}>
                              {pendingFilters.statuses.includes(status) && (
                                <svg className="filter-checkbox-mark" viewBox="0 0 10 10" fill="none">
                                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </div>
                            <span className="filter-option-label">{getStatusLabel(status)}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="filter-panel-footer">
                    <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
                    <button className="filter-apply-btn" onClick={applyFilters}>
                      Apply({pendingFilters.clients.length + pendingFilters.projects.length + pendingFilters.statuses.length})
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className="view-toggle-btn active" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-107.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div className="table-container">
        <div className="table-header">
          <button className="table-header-cell col-client" onClick={() => handleSort('title')}>
            <span className="table-header-text">Client</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-sort" />
          </button>
          <button className="table-header-cell col-project" onClick={() => handleSort('title')}>
            <span className="table-header-text">Project</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-sort" />
          </button>
          <button className="table-header-cell col-step" onClick={() => handleSort('title')}>
            <span className="table-header-text">Step</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-sort" />
          </button>
          <button className="table-header-cell col-task" onClick={() => handleSort('status')}>
            <span className="table-header-text">Task</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="table-header-sort" />
          </button>
          <div className="table-header-cell col-status">
            <span className="table-header-text">Status</span>
          </div>
          <div className="col-actions" />
        </div>
        {loading ? (
          [...Array(5)].map((_, i) => (
            <div key={i} className="skeleton-row">
              <div className="skeleton-cell loading-skeleton" style={{ width: 265 }} />
              <div className="skeleton-cell loading-skeleton" style={{ width: 265 }} />
              <div className="skeleton-cell loading-skeleton" style={{ width: 221 }} />
              <div className="skeleton-cell loading-skeleton" style={{ width: 220 }} />
              <div className="skeleton-cell loading-skeleton" style={{ width: 160 }} />
            </div>
          ))
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks found.</p>
          </div>
        ) : (
          tasks.map(task => (
            <div key={task.id} className="table-row">
              <div className="cell-client">
                <span className="cell-client-text">{task.client_name}</span>
              </div>
              <div className="cell-project">
                <span className="cell-project-text">{task.project_name}</span>
              </div>
              <div className="cell-step">
                <span className="cell-step-text">{task.step_name}</span>
              </div>
              <div className="cell-task">
                <span className={`status-dot ${task.status}`} />
                <span className="cell-task-text">{getStatusLabel(task.status)}</span>
              </div>
              <div className="cell-status">
                {task.status === 'completed' ? (
                  <div className="btn-completed">
                    <span className="btn-completed-text">Completed</span>
                    <img src={`${BASE}/icons/svg-114.svg`} alt="check" className="btn-completed-icon" />
                  </div>
                ) : (
                  <button
                    className="btn-mark-completed"
                    onClick={() => handleComplete(task.id)}
                    disabled={completing === task.id}
                  >
                    {completing === task.id ? 'Completing…' : 'Mark as Completed'}
                  </button>
                )}
              </div>
              <div className="cell-actions" />
            </div>
          ))
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="page-size-selector">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-select"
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
            disabled={pagination.page <= 1}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {[...Array(Math.min(pagination.total_pages, 5))].map((_, i) => {
            const page = i + 1;
            return (
              <button
                key={page}
                className={`pagination-page ${pagination.page === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && (
        <div className={`toast ${toast.error ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}