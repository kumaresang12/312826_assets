import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist, get_filter_options, update_task_status } from '../api-client';
import type { WorklistResponse, FilterOptions, TaskRow, WorklistParams, TaskStatus } from '../types';

interface FilterState {
  client_id: string[];
  project_id: string[];
  status: string[];
}

type SortField = 'client_name' | 'project_name' | 'step_display' | 'task_name' | 'status';
type SortDirection = 'asc' | 'desc';

export default function WorklistFlatPage() {
  const navigate = useNavigate();
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({ client_id: [], project_id: [], status: [] });
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ client_id: [], project_id: [], status: [] });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const loadData = useCallback(async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const [worklistData, filtersData] = await Promise.all([
        get_worklist({ view: 'flat', page_size: params.page_size || pageSize, page: params.page || page, ...params }),
        get_filter_options()
      ]);
      setWorklist(worklistData);
      setFilterOptions(filtersData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search) {
        loadData({ search, ...filters });
      } else {
        loadData(filters);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters, loadData]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleOpenFilterDrawer = () => {
    setPendingFilters({ ...filters });
    setFilterDrawerOpen(true);
  };

  const handleCloseFilterDrawer = () => {
    setFilterDrawerOpen(false);
  };

  const handlePendingFilterChange = (type: keyof FilterState, value: string, isAll: boolean = false) => {
    setPendingFilters((prev) => {
      if (isAll) {
        if (type === 'client_id' && filterOptions?.clients) {
          const allIds = filterOptions.clients.map(c => c.id);
          const allSelected = allIds.every(id => prev.client_id.includes(id));
          return { ...prev, client_id: allSelected ? [] : allIds };
        }
        if (type === 'project_id' && filterOptions?.projects) {
          const allIds = filterOptions.projects.map(p => p.id);
          const allSelected = allIds.every(id => prev.project_id.includes(id));
          return { ...prev, project_id: allSelected ? [] : allIds };
        }
        if (type === 'status' && filterOptions?.statuses) {
          const allStatuses = filterOptions.statuses;
          const allSelected = allStatuses.every(s => prev.status.includes(s));
          return { ...prev, status: allSelected ? [] : [...allStatuses] };
        }
        return prev;
      }
      const current = prev[type];
      if (current.includes(value)) {
        return { ...prev, [type]: current.filter((v) => v !== value) };
      }
      return { ...prev, [type]: [...current, value] };
    });
  };

  const handleClearFilters = () => {
    setPendingFilters({ client_id: [], project_id: [], status: [] });
  };

  const handleApplyFilters = () => {
    setFilters(pendingFilters);
    setFilterDrawerOpen(false);
  };

  const getActiveFilterCount = () => {
    return pendingFilters.client_id.length + pendingFilters.project_id.length + pendingFilters.status.length;
  };

  const isAllClientsSelected = () => {
    if (!filterOptions?.clients) return false;
    return filterOptions.clients.every(c => pendingFilters.client_id.includes(c.id));
  };

  const isAllProjectsSelected = () => {
    if (!filterOptions?.projects) return false;
    return filterOptions.projects.every(p => pendingFilters.project_id.includes(p.id));
  };

  const isAllStatusesSelected = () => {
    if (!filterOptions?.statuses) return false;
    return filterOptions.statuses.every(s => pendingFilters.status.includes(s));
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      setToast({ message: 'Task marked as completed', type: 'success' });
      loadData({ search, ...filters });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setPageSize(newSize);
    setPage(1);
    loadData({ search, ...filters, page_size: newSize, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    loadData({ search, ...filters, page: newPage });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getStatusDotClass = (status: TaskStatus) => {
    switch (status) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      case 'Completed': return 'completed';
      default: return '';
    }
  };

  const getFlatTasks = (): TaskRow[] => {
    if (worklist?.flat_items) {
      return worklist.flat_items;
    }
    if (!worklist?.items) return [];
    const tasks: TaskRow[] = [];
    worklist.items.forEach((client) => {
      client.projects.forEach((project) => {
        project.tasks.forEach((task) => {
          tasks.push(task);
        });
      });
    });
    return tasks;
  };

  const sortTasks = (tasks: TaskRow[]): TaskRow[] => {
    if (!sortField) return tasks;
    return [...tasks].sort((a, b) => {
      let aVal = a[sortField] || '';
      let bVal = b[sortField] || '';
      if (sortField === 'step_display') {
        aVal = a.step_display || `${a.phase_name} / ${a.step_name}`;
        bVal = b.step_display || `${b.phase_name} / ${b.step_name}`;
      }
      const comparison = String(aVal).localeCompare(String(bVal));
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  };

  const allTasks = sortTasks(getFlatTasks());
  const totalItems = worklist?.pagination?.total_items || allTasks.length;
  const totalPages = worklist?.pagination?.total_pages || Math.ceil(totalItems / pageSize);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-controls">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={handleOpenFilterDrawer}>
            <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn" onClick={() => navigate('/worklist')}>
              <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn active">
              <img src={`${BASE}/icons/svg-60.svg`} alt="grid view" />
            </button>
          </div>
        </div>
        <div className="worklist-flat-table">
          <div className="worklist-flat-header">
            <button className="worklist-flat-header-cell client" onClick={() => handleSort('client_name')}>
              <span>Client</span>
              <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="worklist-flat-header-cell project" onClick={() => handleSort('project_name')}>
              <span>Project</span>
              <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="worklist-flat-header-cell step" onClick={() => handleSort('step_display')}>
              <span>Step</span>
              <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </button>
            <button className="worklist-flat-header-cell task" onClick={() => handleSort('task_name')}>
              <span>Task</span>
              <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
            </button>
            <div className="worklist-flat-header-cell status">
              <span>Status</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-spinner">Loading...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : allTasks.length === 0 ? (
            <div className="empty-state">No tasks found.</div>
          ) : (
            allTasks.map((task) => (
              <div key={task.task_id} className="worklist-flat-row">
                <div className="worklist-flat-cell client">{task.client_name}</div>
                <div className="worklist-flat-cell project">{task.project_name}</div>
                <div className="worklist-flat-cell step">{task.step_display || `${task.phase_name} / ${task.step_name}`}</div>
                <div className="worklist-flat-cell task">
                  <span className={`task-type-dot ${getStatusDotClass(task.status)}`} />
                  <span>{task.status}</span>
                </div>
                <div className="worklist-flat-cell status">
                  {task.status === 'Completed' ? (
                    <span className="task-status-completed">
                      <span>Completed</span>
                      <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 13, height: 13 }} />
                    </span>
                  ) : (
                    <button
                      className="task-status-btn"
                      onClick={() => handleMarkCompleted(task.task_id)}
                      disabled={updatingTask === task.task_id}
                    >
                      {updatingTask === task.task_id ? 'Updating…' : 'Mark as Completed'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="worklist-footer">
          <div className="worklist-footer-left">
            <span className="worklist-footer-summary">Showing {startItem}–{endItem} of {totalItems} results</span>
            <div className="worklist-footer-pagination">
              <span>Results per page</span>
              <select className="page-size-select" value={pageSize} onChange={handlePageSizeChange}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="worklist-footer-pages">
            <button
              className="page-btn"
              disabled={page === 1}
              onClick={() => handlePageChange(page - 1)}
              style={{ opacity: page === 1 ? 0.4 : 1 }}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: 16, height: 16 }} />
            </button>
            {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                className={`page-num-btn ${page === p ? 'active' : ''}`}
                onClick={() => handlePageChange(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="page-btn"
              disabled={page === totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
      </div>
      <div className="page-footer">
        <span className="page-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {filterDrawerOpen && (
        <>
          <div className="filter-panel-overlay" onClick={handleCloseFilterDrawer} />
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-content">
              <div className="filter-panel-columns">
                <div className="filter-panel-column">
                  <div className="filter-panel-label">CLIENT</div>
                  <div className="filter-panel-options">
                    <label className="filter-panel-option">
                      <div className={`filter-checkbox ${isAllClientsSelected() ? 'checked' : ''}`}>
                        {isAllClientsSelected() && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                      </div>
                      <input
                        type="checkbox"
                        checked={isAllClientsSelected()}
                        onChange={() => handlePendingFilterChange('client_id', '', true)}
                        style={{ display: 'none' }}
                      />
                      <span>All</span>
                    </label>
                    {filterOptions?.clients?.map((client) => (
                      <label key={client.id} className="filter-panel-option">
                        <div className={`filter-checkbox ${pendingFilters.client_id.includes(client.id) ? 'checked' : ''}`}>
                          {pendingFilters.client_id.includes(client.id) && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                        </div>
                        <input
                          type="checkbox"
                          checked={pendingFilters.client_id.includes(client.id)}
                          onChange={() => handlePendingFilterChange('client_id', client.id)}
                          style={{ display: 'none' }}
                        />
                        <span>{client.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-panel-divider-vertical" />
                <div className="filter-panel-column">
                  <div className="filter-panel-label">PROJECT</div>
                  <div className="filter-panel-options">
                    <label className="filter-panel-option">
                      <div className={`filter-checkbox ${isAllProjectsSelected() ? 'checked' : ''}`}>
                        {isAllProjectsSelected() && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                      </div>
                      <input
                        type="checkbox"
                        checked={isAllProjectsSelected()}
                        onChange={() => handlePendingFilterChange('project_id', '', true)}
                        style={{ display: 'none' }}
                      />
                      <span>All</span>
                    </label>
                    {filterOptions?.projects?.map((project) => (
                      <label key={project.id} className="filter-panel-option">
                        <div className={`filter-checkbox ${pendingFilters.project_id.includes(project.id) ? 'checked' : ''}`}>
                          {pendingFilters.project_id.includes(project.id) && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                        </div>
                        <input
                          type="checkbox"
                          checked={pendingFilters.project_id.includes(project.id)}
                          onChange={() => handlePendingFilterChange('project_id', project.id)}
                          style={{ display: 'none' }}
                        />
                        <span>{project.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-panel-divider-vertical" />
                <div className="filter-panel-column">
                  <div className="filter-panel-label">TASK</div>
                  <div className="filter-panel-options">
                    <label className="filter-panel-option">
                      <div className={`filter-checkbox ${isAllStatusesSelected() ? 'checked' : ''}`}>
                        {isAllStatusesSelected() && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                      </div>
                      <input
                        type="checkbox"
                        checked={isAllStatusesSelected()}
                        onChange={() => handlePendingFilterChange('status', '', true)}
                        style={{ display: 'none' }}
                      />
                      <span>All</span>
                    </label>
                    {filterOptions?.statuses?.map((status) => (
                      <label key={status} className="filter-panel-option">
                        <div className={`filter-checkbox ${pendingFilters.status.includes(status) ? 'checked' : ''}`}>
                          {pendingFilters.status.includes(status) && <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 9, height: 7 }} />}
                        </div>
                        <input
                          type="checkbox"
                          checked={pendingFilters.status.includes(status)}
                          onChange={() => handlePendingFilterChange('status', status)}
                          style={{ display: 'none' }}
                        />
                        <span>{status}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="filter-panel-divider" />
            <div className="filter-panel-footer">
              <button className="filter-panel-clear" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-panel-apply" onClick={handleApplyFilters}>
                Apply{getActiveFilterCount() > 0 ? `(${getActiveFilterCount()})` : ''}
              </button>
            </div>
          </div>
        </>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </>
  );
}