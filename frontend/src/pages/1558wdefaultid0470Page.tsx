import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filters, update_task_status } from '../api-client';
import type { WorklistTask, WorklistFilterOptions, TaskStatus } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

interface FilterState {
  client_ids: string[];
  project_ids: string[];
  task_types: string[];
}

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WorklistFilterOptions | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<FilterState>({
    client_ids: [],
    project_ids: [],
    task_types: []
  });
  const [tempFilters, setTempFilters] = useState<FilterState>({
    client_ids: [],
    project_ids: [],
    task_types: []
  });

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_worklist_tasks({
        search: search || undefined,
        client_id: selectedFilters.client_ids.length > 0 ? selectedFilters.client_ids : undefined,
        project_id: selectedFilters.project_ids.length > 0 ? selectedFilters.project_ids : undefined,
        task_type: selectedFilters.task_types.length > 0 ? selectedFilters.task_types : undefined,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize,
        view
      });
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortOrder, page, pageSize, view, selectedFilters]);

  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilters(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadTasks();
    loadFilters();
  }, [loadTasks, loadFilters]);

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
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTaskId(task.id);
    try {
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTaskId(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const handleViewChange = (newView: 'flat' | 'grouped') => {
    if (newView === 'grouped') {
      navigate('/worklist/grouped');
    } else {
      setView(newView);
    }
  };

  const openFilterPanel = () => {
    setTempFilters({ ...selectedFilters });
    setFilterPanelOpen(true);
  };

  const closeFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleClientFilterChange = (clientId: string, checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      client_ids: checked
        ? [...prev.client_ids, clientId]
        : prev.client_ids.filter(id => id !== clientId)
    }));
  };

  const handleProjectFilterChange = (projectId: string, checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      project_ids: checked
        ? [...prev.project_ids, projectId]
        : prev.project_ids.filter(id => id !== projectId)
    }));
  };

  const handleTaskTypeFilterChange = (taskType: string, checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      task_types: checked
        ? [...prev.task_types, taskType]
        : prev.task_types.filter(t => t !== taskType)
    }));
  };

  const handleAllClientsChange = (checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      client_ids: checked ? [] : prev.client_ids
    }));
  };

  const handleAllProjectsChange = (checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      project_ids: checked ? [] : prev.project_ids
    }));
  };

  const handleAllTaskTypesChange = (checked: boolean) => {
    setTempFilters(prev => ({
      ...prev,
      task_types: checked ? [] : prev.task_types
    }));
  };

  const applyFilters = () => {
    setSelectedFilters({ ...tempFilters });
    setPage(1);
    setFilterPanelOpen(false);
  };

  const clearAllFilters = () => {
    setTempFilters({
      client_ids: [],
      project_ids: [],
      task_types: []
    });
  };

  const getActiveFilterCount = () => {
    return tempFilters.client_ids.length + tempFilters.project_ids.length + tempFilters.task_types.length;
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (error) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. {error}</p>
          <button className="retry-btn" onClick={loadTasks}>Retry</button>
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
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewChange('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`}
            onClick={() => handleViewChange('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="worklist-table-container">
        <table className="worklist-table">
          <thead className="worklist-table-header">
            <tr>
              <th>
                <button className="sortable-header" onClick={() => handleSort('client_name')}>
                  Client
                  <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                </button>
              </th>
              <th>
                <button className="sortable-header" onClick={() => handleSort('project_name')}>
                  Project
                  <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                </button>
              </th>
              <th>
                <button className="sortable-header" onClick={() => handleSort('step_name')}>
                  Step
                  <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                </button>
              </th>
              <th>
                <button className="sortable-header" onClick={() => handleSort('task_type')}>
                  Task
                  <img src={`${BASE}/icons/svg-109.svg`} alt="" className="sort-icon" />
                </button>
              </th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody className="worklist-table-body">
            {loading ? (
              [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                <tr key={i}>
                  <td><div className="loading-skeleton" style={{ width: 80, height: 20 }} /></td>
                  <td><div className="loading-skeleton" style={{ width: 150, height: 20 }} /></td>
                  <td><div className="loading-skeleton" style={{ width: 120, height: 20 }} /></td>
                  <td><div className="loading-skeleton" style={{ width: 100, height: 20 }} /></td>
                  <td><div className="loading-skeleton" style={{ width: 110, height: 28 }} /></td>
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
              tasks.map(task => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td className="cell-project">{task.project_name}</td>
                  <td className="cell-step">{task.step_name}</td>
                  <td>
                    <div className="cell-task">
                      <span className={`task-dot ${task.task_type}`} />
                      <span className="task-label">{getTaskTypeLabel(task.task_type)}</span>
                    </div>
                  </td>
                  <td>
                    {task.status === 'completed' ? (
                      <button
                        className="status-btn completed"
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTaskId === task.id}
                      >
                        Completed
                        <img src={`${BASE}/icons/svg-114.svg`} alt="" />
                      </button>
                    ) : (
                      <button
                        className="status-btn pending"
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTaskId === task.id}
                      >
                        {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                      </button>
                    )}
                  </td>
                  <td>
                    <button className="row-action-btn" style={{ background: 'var(--gradient-button)', opacity: 0 }}>
                      <img src={`${BASE}/icons/svg-126.svg`} alt="Go" style={{ width: 16, height: 16 }} />
                    </button>
                  </td>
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
              className="per-page-select"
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
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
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
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {filterPanelOpen && (
        <div className="filter-drawer-overlay" onClick={closeFilterPanel}>
          <div className="filter-drawer" onClick={(e) => e.stopPropagation()}>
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
                      checked={tempFilters.client_ids.length === 0}
                      onChange={(e) => handleAllClientsChange(e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filters?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempFilters.client_ids.includes(client.id)}
                        onChange={(e) => handleClientFilterChange(client.id, e.target.checked)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{client.name}</span>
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
                      checked={tempFilters.project_ids.length === 0}
                      onChange={(e) => handleAllProjectsChange(e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filters?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempFilters.project_ids.includes(project.id)}
                        onChange={(e) => handleProjectFilterChange(project.id, e.target.checked)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{project.name}</span>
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
                      checked={tempFilters.task_types.length === 0}
                      onChange={(e) => handleAllTaskTypesChange(e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.task_types.includes('review')}
                      onChange={(e) => handleTaskTypeFilterChange('review', e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">Review</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.task_types.includes('approval')}
                      onChange={(e) => handleTaskTypeFilterChange('approval', e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">Approval</span>
                  </label>
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempFilters.task_types.includes('input_required')}
                      onChange={(e) => handleTaskTypeFilterChange('input_required', e.target.checked)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">Input Required</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="filter-drawer-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}