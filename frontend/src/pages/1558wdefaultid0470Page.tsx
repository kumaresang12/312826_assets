import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistTasksParams, TaskStatus, WorklistFilterOptions } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAllChecked, setClientAllChecked] = useState(true);
  const [projectAllChecked, setProjectAllChecked] = useState(true);
  const [taskAllChecked, setTaskAllChecked] = useState(true);
  const [appliedFiltersCount, setAppliedFiltersCount] = useState(0);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch {
      setFilterOptions(null);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistTasksParams = {
        search: search || undefined,
        sort_by: sortBy,
        order,
        page,
        page_size: pageSize,
        view: viewMode,
      };
      const data = await get_worklist_tasks(params);
      setTasks(data.items);
      setTotalItems(data.pagination.total_items);
      setTotalPages(data.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, order, page, pageSize, viewMode]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks();
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTask(task.id);
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
      );
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const formatTaskType = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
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
    setClientAllChecked(newSet.size === 0);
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
    setProjectAllChecked(newSet.size === 0);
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
    setTaskAllChecked(newSet.size === 0);
  };

  const handleClearAll = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
    setClientAllChecked(true);
    setProjectAllChecked(true);
    setTaskAllChecked(true);
  };

  const handleApplyFilters = () => {
    let count = 0;
    if (!clientAllChecked) count += selectedClients.size;
    if (!projectAllChecked) count += selectedProjects.size;
    if (!taskAllChecked) count += selectedTaskTypes.size;
    setAppliedFiltersCount(count);
    setIsFilterOpen(false);
    setPage(1);
  };

  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    } else {
      setViewMode('flat');
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="main-container">
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-controls">
          <div className="search-input-wrapper">
            <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={() => setIsFilterOpen(!isFilterOpen)}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
              onClick={() => handleViewToggle('flat')}
            >
              <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
              onClick={() => handleViewToggle('grouped')}
            >
              <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
            </button>
          </div>
        </div>
        <div className="worklist-table-wrapper">
          <div className="worklist-table-container">
            {loading ? (
              <div style={{ padding: 48 }}>
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="loading-skeleton" style={{ height: 53, marginBottom: 1 }} />
                ))}
              </div>
            ) : error ? (
              <div className="error-state">
                <p>Unable to load tasks. Please try again.</p>
                <button onClick={loadTasks} style={{ marginTop: 12, padding: '8px 16px', cursor: 'pointer' }}>
                  Retry
                </button>
              </div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <p>No tasks found.</p>
              </div>
            ) : (
              <table className="worklist-table">
                <thead className="worklist-table-header">
                  <tr>
                    <th className="col-client">
                      <button className="sortable-header" onClick={() => handleSort('client_name')}>
                        Client
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                      </button>
                    </th>
                    <th className="col-project">
                      <button className="sortable-header" onClick={() => handleSort('project_name')}>
                        Project
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                      </button>
                    </th>
                    <th className="col-step">
                      <button className="sortable-header" onClick={() => handleSort('step_name')}>
                        Step
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                      </button>
                    </th>
                    <th className="col-task">
                      <button className="sortable-header" onClick={() => handleSort('task_type')}>
                        Task
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                      </button>
                    </th>
                    <th className="col-status">Status</th>
                    <th className="col-action"></th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.id} className="worklist-table-row">
                      <td className="col-client">
                        <span className="client-name">{task.client_name}</span>
                      </td>
                      <td className="col-project">
                        <span className="project-name">{task.project_name}</span>
                      </td>
                      <td className="col-step">
                        <span className="step-name">{task.step_name}</span>
                      </td>
                      <td className="col-task">
                        <div className="task-type">
                          <span className={`task-type-dot ${task.task_type}`} />
                          <span className="task-type-text">{formatTaskType(task.task_type)}</span>
                        </div>
                      </td>
                      <td className="col-status">
                        <button
                          className={`status-btn ${task.status}`}
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTask === task.id}
                        >
                          {updatingTask === task.id ? (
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
                      <td className="col-action"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {isFilterOpen && (
            <div className="filter-panel">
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
                        checked={clientAllChecked}
                        onChange={(e) => handleClientAllChange(e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">All</span>
                    </label>
                    {filterOptions?.clients.map((client) => (
                      <label key={client.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={selectedClients.has(client.id)}
                          onChange={(e) => handleClientChange(client.id, e.target.checked)}
                          className="filter-checkbox"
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
                        checked={projectAllChecked}
                        onChange={(e) => handleProjectAllChange(e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">All</span>
                    </label>
                    {filterOptions?.projects.map((project) => (
                      <label key={project.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={selectedProjects.has(project.id)}
                          onChange={(e) => handleProjectChange(project.id, e.target.checked)}
                          className="filter-checkbox"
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
                        checked={taskAllChecked}
                        onChange={(e) => handleTaskAllChange(e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">All</span>
                    </label>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has('review')}
                        onChange={(e) => handleTaskTypeChange('review', e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">Review</span>
                    </label>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has('approval')}
                        onChange={(e) => handleTaskTypeChange('approval', e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">Approval</span>
                    </label>
                    <label className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={selectedTaskTypes.has('input_required')}
                        onChange={(e) => handleTaskTypeChange('input_required', e.target.checked)}
                        className="filter-checkbox"
                      />
                      <span className="filter-checkbox-text">Input Required</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>
                  Apply({appliedFiltersCount > 0 ? appliedFiltersCount : selectedClients.size + selectedProjects.size + selectedTaskTypes.size || 2})
                </button>
              </div>
            </div>
          )}
        </div>
        {!loading && !error && tasks.length > 0 && (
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
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
              >
                <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
              </button>
              {[...Array(Math.min(totalPages, 3))].map((_, i) => {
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
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
              >
                <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
              </button>
            </div>
          </div>
        )}
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}