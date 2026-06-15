import { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filters } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, WorklistFilterOptions } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTaskTypesSelected, setAllTaskTypesSelected] = useState(true);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);

  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist_tasks(params);
      setTasks(data.items);
      setTotalItems(data.pagination.total_items);
      setTotalPages(data.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_worklist_filters();
      setFilterOptions(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    const params: WorklistTaskListParams = {
      search,
      sort_by: sortBy,
      order: sortOrder,
      page,
      page_size: pageSize
    };
    if (!allClientsSelected && selectedClients.length > 0) {
      params.client_id = selectedClients;
    }
    if (!allProjectsSelected && selectedProjects.length > 0) {
      params.project_id = selectedProjects;
    }
    if (!allTaskTypesSelected && selectedTaskTypes.length > 0) {
      params.task_type = selectedTaskTypes;
    }
    loadTasks(params);
  }, [sortBy, sortOrder, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes, allClientsSelected, allProjectsSelected, allTaskTypesSelected, loadTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: WorklistTaskListParams = {
        search,
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pageSize
      };
      if (!allClientsSelected && selectedClients.length > 0) {
        params.client_id = selectedClients;
      }
      if (!allProjectsSelected && selectedProjects.length > 0) {
        params.project_id = selectedProjects;
      }
      if (!allTaskTypesSelected && selectedTaskTypes.length > 0) {
        params.task_type = selectedTaskTypes;
      }
      loadTasks(params);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      const params: WorklistTaskListParams = {
        search,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize
      };
      if (!allClientsSelected && selectedClients.length > 0) {
        params.client_id = selectedClients;
      }
      if (!allProjectsSelected && selectedProjects.length > 0) {
        params.project_id = selectedProjects;
      }
      if (!allTaskTypesSelected && selectedTaskTypes.length > 0) {
        params.task_type = selectedTaskTypes;
      }
      loadTasks(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, sortOrder, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes, allClientsSelected, allProjectsSelected, allTaskTypesSelected, loadTasks]);

  useEffect(() => {
    let count = 0;
    if (!allClientsSelected && selectedClients.length > 0) count++;
    if (!allProjectsSelected && selectedProjects.length > 0) count++;
    if (!allTaskTypesSelected && selectedTaskTypes.length > 0) count++;
    setActiveFiltersCount(count);
  }, [allClientsSelected, allProjectsSelected, allTaskTypesSelected, selectedClients, selectedProjects, selectedTaskTypes]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    const newStatus: TaskStatus = task.status === 'Mark as Completed' ? 'Completed' : 'Mark as Completed';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const getTaskIndicatorClass = (taskType: string) => {
    if (taskType === 'Review') return 'task-indicator review';
    if (taskType === 'Approval') return 'task-indicator approval';
    return 'task-indicator input-required';
  };

  const handleClientToggle = (clientId: string) => {
    if (clientId === 'all') {
      setAllClientsSelected(!allClientsSelected);
      if (!allClientsSelected) {
        setSelectedClients([]);
      }
    } else {
      setAllClientsSelected(false);
      setSelectedClients(prev =>
        prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
      );
    }
  };

  const handleProjectToggle = (projectId: string) => {
    if (projectId === 'all') {
      setAllProjectsSelected(!allProjectsSelected);
      if (!allProjectsSelected) {
        setSelectedProjects([]);
      }
    } else {
      setAllProjectsSelected(false);
      setSelectedProjects(prev =>
        prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
      );
    }
  };

  const handleTaskTypeToggle = (taskType: string) => {
    if (taskType === 'all') {
      setAllTaskTypesSelected(!allTaskTypesSelected);
      if (!allTaskTypesSelected) {
        setSelectedTaskTypes([]);
      }
    } else {
      setAllTaskTypesSelected(false);
      setSelectedTaskTypes(prev =>
        prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
      );
    }
  };

  const handleClearAll = () => {
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTaskTypesSelected(true);
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };

  const handleApplyFilters = () => {
    setFilterPanelOpen(false);
    setPage(1);
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-row">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" aria-label="Filter" onClick={() => setFilterPanelOpen(!filterPanelOpen)} style={{ borderColor: filterPanelOpen ? 'var(--color-secondary)' : 'var(--color-text-secondary)' }}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => setView('flat')}
            aria-label="List view"
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`}
            onClick={() => setView('grouped')}
            aria-label="Grouped view"
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        {error ? (
          <div className="empty-state">
            <span className="empty-state-text" style={{ color: 'var(--color-error)' }}>Unable to load tasks. {error}</span>
            <button
              className="status-btn mark-completed"
              style={{ marginTop: 12 }}
              onClick={() => loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize })}
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <div className="th-content" onClick={() => handleSort('client_name')}>
                      Client
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('project_name')}>
                      Project
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('step_name')}>
                      Step
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('task_type')}>
                      Task
                      <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="th-sort-icon" />
                    </div>
                  </th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <tr key={i}>
                      <td><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 150, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 120, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 100, height: 20 }} /></td>
                      <td><div className="loading-skeleton" style={{ width: 120, height: 28 }} /></td>
                      <td></td>
                    </tr>
                  ))
                ) : tasks.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">
                        <span className="empty-state-text">No tasks pending</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  tasks.map(task => (
                    <tr key={task.id}>
                      <td className="cell-client">{task.client_name}</td>
                      <td className="cell-text">{task.project_name}</td>
                      <td className="cell-text">{task.step_name}</td>
                      <td>
                        <div className="cell-task">
                          <span className={getTaskIndicatorClass(task.task_type)} />
                          <span className="task-label">{task.task_type}</span>
                        </div>
                      </td>
                      <td>
                        {task.status === 'Completed' ? (
                          <button
                            className="status-btn completed"
                            onClick={() => handleStatusToggle(task)}
                            disabled={updatingId === task.id}
                          >
                            Completed
                            <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                          </button>
                        ) : (
                          <button
                            className="status-btn mark-completed"
                            onClick={() => handleStatusToggle(task)}
                            disabled={updatingId === task.id}
                          >
                            {updatingId === task.id ? 'Updating...' : 'Mark as Completed'}
                          </button>
                        )}
                      </td>
                      <td className="cell-action"></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        {filterPanelOpen && (
          <div className="filter-drawer">
            <div className="filter-drawer-header">
              <span className="filter-drawer-title">Filters</span>
            </div>
            <div className="filter-drawer-content">
              <div className="filter-section">
                <span className="filter-section-title">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={allClientsSelected}
                      onChange={() => handleClientToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!allClientsSelected && selectedClients.includes(client.id)}
                        onChange={() => handleClientToggle(client.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span>{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-title">PROJECT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={allProjectsSelected}
                      onChange={() => handleProjectToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!allProjectsSelected && selectedProjects.includes(project.id)}
                        onChange={() => handleProjectToggle(project.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span>{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-title">TASK</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={allTaskTypesSelected}
                      onChange={() => handleTaskTypeToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={!allTaskTypesSelected && selectedTaskTypes.includes(taskType)}
                        onChange={() => handleTaskTypeToggle(taskType)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span>{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-drawer-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({activeFiltersCount})
              </button>
            </div>
          </div>
        )}
      </div>
      {!error && !loading && tasks.length > 0 && (
        <div className="pagination-row">
          <div className="pagination-info">
            <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
            <div className="pagination-per-page">
              <span className="pagination-text">Results per page</span>
              <select
                className="per-page-select"
                value={pageSize}
                onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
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
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
            </button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`pagination-btn ${page === p ? 'active' : ''}`}
                onClick={() => setPage(p)}
              >
                <span className="pagination-btn-text">{p}</span>
              </button>
            ))}
            <button
              className="pagination-btn"
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
            </button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('error') || toast.includes('Unable') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}