import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, toggle_task_completion, get_filter_options } from '../api-client';
import type { WorklistTask, WorklistListParams, FilterOptions } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

interface FilterState {
  clients: Set<string>;
  projects: Set<string>;
  taskTypes: Set<string>;
}

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [togglingTask, setTogglingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [pendingFilters, setPendingFilters] = useState<FilterState>({
    clients: new Set(['all']),
    projects: new Set(['all']),
    taskTypes: new Set(['all'])
  });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    clients: new Set(['all']),
    projects: new Set(['all']),
    taskTypes: new Set(['all'])
  });

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_filter_options();
      setFilterOptions(options);
    } catch {
      // Silently fail, filters will just be empty
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistListParams = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        order,
        view: viewMode
      };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (!appliedFilters.clients.has('all') && appliedFilters.clients.size > 0) {
        params.client_id = Array.from(appliedFilters.clients)[0];
      }
      if (!appliedFilters.projects.has('all') && appliedFilters.projects.size > 0) {
        params.project_id = Array.from(appliedFilters.projects)[0];
      }
      if (!appliedFilters.taskTypes.has('all') && appliedFilters.taskTypes.size > 0) {
        const taskType = Array.from(appliedFilters.taskTypes)[0];
        if (taskType === 'Review' || taskType === 'Approval' || taskType === 'Input Required') {
          params.task_type = taskType;
        }
      }
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, order, search, viewMode, appliedFilters]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks();
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounce(t);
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

  const handleToggleComplete = async (task: WorklistTask) => {
    if (togglingTask) return;
    setTogglingTask(task.id);
    const newCompleted = task.status !== 'completed';
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, status: newCompleted ? 'completed' : 'pending' } : t
      )
    );
    try {
      await toggle_task_completion(task.id, { completed: newCompleted });
      setToast(newCompleted ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, status: task.status } : t
        )
      );
      setToast((e as Error).message);
    } finally {
      setTogglingTask(null);
    }
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setPage(1);
  };

  const handleFilterToggle = () => {
    if (!isFilterOpen) {
      setPendingFilters({
        clients: new Set(appliedFilters.clients),
        projects: new Set(appliedFilters.projects),
        taskTypes: new Set(appliedFilters.taskTypes)
      });
    }
    setIsFilterOpen(!isFilterOpen);
  };

  const handleFilterChange = (category: 'clients' | 'projects' | 'taskTypes', value: string) => {
    setPendingFilters((prev) => {
      const newSet = new Set(prev[category]);
      if (value === 'all') {
        return {
          ...prev,
          [category]: new Set(['all'])
        };
      } else {
        newSet.delete('all');
        if (newSet.has(value)) {
          newSet.delete(value);
          if (newSet.size === 0) {
            newSet.add('all');
          }
        } else {
          newSet.add(value);
        }
        return {
          ...prev,
          [category]: newSet
        };
      }
    });
  };

  const handleClearAll = () => {
    setPendingFilters({
      clients: new Set(['all']),
      projects: new Set(['all']),
      taskTypes: new Set(['all'])
    });
  };

  const handleApplyFilters = () => {
    setAppliedFilters({
      clients: new Set(pendingFilters.clients),
      projects: new Set(pendingFilters.projects),
      taskTypes: new Set(pendingFilters.taskTypes)
    });
    setPage(1);
    setIsFilterOpen(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (!pendingFilters.clients.has('all')) count += pendingFilters.clients.size;
    if (!pendingFilters.projects.has('all')) count += pendingFilters.projects.size;
    if (!pendingFilters.taskTypes.has('all')) count += pendingFilters.taskTypes.size;
    return count;
  };

  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review':
        return 'review';
      case 'Approval':
        return 'approval';
      case 'Input Required':
        return 'input-required';
      default:
        return '';
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const activeFilterCount = getActiveFilterCount();

  const clientOptions = filterOptions?.clients || [];
  const projectOptions = filterOptions?.projects || [];
  const taskTypeOptions = filterOptions?.task_types || ['Review', 'Approval', 'Input Required'];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="worklist-toolbar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-btn-container">
          <button
            className={`filter-btn ${isFilterOpen ? 'active' : ''}`}
            type="button"
            onClick={handleFilterToggle}
          >
            <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
          </button>
        </div>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List View" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped View" />
          </button>
        </div>

        {isFilterOpen && (
          <>
            <div className="filter-panel-overlay" onClick={() => setIsFilterOpen(false)} />
            <div className="filter-panel">
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-content">
                <div className="filter-section">
                  <div className="filter-section-title">CLIENT</div>
                  <div className="filter-options">
                    <label className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={pendingFilters.clients.has('all')}
                        onChange={() => handleFilterChange('clients', 'all')}
                      />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {clientOptions.map((client) => (
                      <label key={client.id} className="filter-checkbox">
                        <input
                          type="checkbox"
                          checked={pendingFilters.clients.has(client.id)}
                          onChange={() => handleFilterChange('clients', client.id)}
                        />
                        <span className="filter-checkbox-label">{client.name}</span>
                      </label>
                    ))}
                    {clientOptions.length === 0 && (
                      <>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.clients.has('apex-global')}
                            onChange={() => handleFilterChange('clients', 'apex-global')}
                          />
                          <span className="filter-checkbox-label">Apex Global</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.clients.has('meridian-corp')}
                            onChange={() => handleFilterChange('clients', 'meridian-corp')}
                          />
                          <span className="filter-checkbox-label">Meridian Corp</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.clients.has('novatech')}
                            onChange={() => handleFilterChange('clients', 'novatech')}
                          />
                          <span className="filter-checkbox-label">NovaTech</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.clients.has('quantum-ltd')}
                            onChange={() => handleFilterChange('clients', 'quantum-ltd')}
                          />
                          <span className="filter-checkbox-label">Quantum Ltd</span>
                        </label>
                      </>
                    )}
                  </div>
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">PROJECT</div>
                  <div className="filter-options">
                    <label className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={pendingFilters.projects.has('all')}
                        onChange={() => handleFilterChange('projects', 'all')}
                      />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {projectOptions.map((project) => (
                      <label key={project.id} className="filter-checkbox">
                        <input
                          type="checkbox"
                          checked={pendingFilters.projects.has(project.id)}
                          onChange={() => handleFilterChange('projects', project.id)}
                        />
                        <span className="filter-checkbox-label">{project.name}</span>
                      </label>
                    ))}
                    {projectOptions.length === 0 && (
                      <>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.projects.has('tech-reinvention')}
                            onChange={() => handleFilterChange('projects', 'tech-reinvention')}
                          />
                          <span className="filter-checkbox-label">Technology Reinvention</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.projects.has('sap-enhancement')}
                            onChange={() => handleFilterChange('projects', 'sap-enhancement')}
                          />
                          <span className="filter-checkbox-label">SAP S/4HANA Enhancement</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.projects.has('sap-optimization')}
                            onChange={() => handleFilterChange('projects', 'sap-optimization')}
                          />
                          <span className="filter-checkbox-label">SAP S/4HANA Optimization</span>
                        </label>
                        <label className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={pendingFilters.projects.has('sap-future')}
                            onChange={() => handleFilterChange('projects', 'sap-future')}
                          />
                          <span className="filter-checkbox-label">SAP S/4HANA Future</span>
                        </label>
                      </>
                    )}
                  </div>
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">TASK</div>
                  <div className="filter-options">
                    <label className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={pendingFilters.taskTypes.has('all')}
                        onChange={() => handleFilterChange('taskTypes', 'all')}
                      />
                      <span className="filter-checkbox-label">All</span>
                    </label>
                    {taskTypeOptions.map((taskType) => (
                      <label key={taskType} className="filter-checkbox">
                        <input
                          type="checkbox"
                          checked={pendingFilters.taskTypes.has(taskType)}
                          onChange={() => handleFilterChange('taskTypes', taskType)}
                        />
                        <span className="filter-checkbox-label">{taskType}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={handleClearAll}>
                  Clear All
                </button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>
                  Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="worklist-table-container">
        {error ? (
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button onClick={loadTasks}>Retry</button>
          </div>
        ) : loading ? (
          <div className="loading-skeleton">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <div key={i} className="skeleton-row" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          <table className="worklist-table">
            <thead className="worklist-table-header">
              <tr>
                <th>
                  <button className="column-header" onClick={() => handleSort('client_name')}>
                    Client
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </button>
                </th>
                <th>
                  <button className="column-header" onClick={() => handleSort('project_name')}>
                    Project
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </button>
                </th>
                <th>
                  <button className="column-header" onClick={() => handleSort('step_name')}>
                    Step
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </button>
                </th>
                <th>
                  <button className="column-header" onClick={() => handleSort('task_type')}>
                    Task
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </button>
                </th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td className="cell-text">{task.project_name}</td>
                  <td className="cell-text">{task.step_name}</td>
                  <td>
                    <div className="cell-task">
                      <span className={`task-dot ${getTaskDotClass(task.task_type)}`} />
                      <span className="task-label">{task.task_type}</span>
                    </div>
                  </td>
                  <td>
                    <button
                      className={`status-btn ${task.status === 'completed' ? 'completed' : 'pending'}`}
                      onClick={() => handleToggleComplete(task)}
                      disabled={togglingTask === task.id}
                    >
                      {task.status === 'completed' ? (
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
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && !error && tasks.length > 0 && (
        <div className="worklist-footer">
          <div className="footer-info">
            <span className="footer-text">
              Showing {startItem}–{endItem} of {totalItems} results
            </span>
            <div className="page-size-selector">
              <span className="footer-text">Results per page</span>
              <select
                className="page-size-select"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
          <div className="pagination">
            <button
              className="pagination-btn"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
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
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
            </button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}