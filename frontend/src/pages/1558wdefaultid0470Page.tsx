import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistTasksParams, WorklistFilterOptions } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [params, setParams] = useState<WorklistTasksParams>({
    page: 1,
    page_size: 10,
    sort_by: 'assigned_at',
    order: 'desc'
  });
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = useCallback(async (currentParams: WorklistTasksParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_worklist_tasks(currentParams);
      setTasks(res.tasks);
      setPagination(res.pagination);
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
    loadTasks(params);
  }, [params, loadTasks]);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks(params);
    }, 60000);
    return () => clearInterval(interval);
  }, [params, loadTasks]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setParams(p => ({ ...p, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    setParams(p => ({
      ...p,
      sort_by: key,
      order: p.sort_by === key && p.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  const handlePageSizeChange = (size: number) => {
    setParams(p => ({ ...p, page_size: size, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setParams(p => ({ ...p, page }));
  };

  const handleToggleStatus = async (task: WorklistTask) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const toggleTaskTypeFilter = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) {
        next.delete(taskType);
      } else {
        next.add(taskType);
      }
      return next;
    });
  };

  const handleApplyFilters = () => {
    const activeFilterCount = selectedClients.size + selectedProjects.size + selectedTaskTypes.size;
    setParams(p => ({
      ...p,
      client_id: selectedClients.size > 0 ? Array.from(selectedClients) : undefined,
      project_id: selectedProjects.size > 0 ? Array.from(selectedProjects) : undefined,
      task_type: selectedTaskTypes.size > 0 ? Array.from(selectedTaskTypes) : undefined,
      page: 1
    }));
    if (activeFilterCount > 0) {
      setToast(`Applied ${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''}`);
    }
    setShowFilters(false);
  };

  const handleClearFilters = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };

  const getActiveFilterCount = () => {
    return selectedClients.size + selectedProjects.size + selectedTaskTypes.size;
  };

  const getTaskTypeClass = (type: string) => {
    switch (type) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const renderStatusButton = (task: WorklistTask) => {
    if (task.status === 'completed') {
      return (
        <button
          className="btn-completed"
          onClick={() => handleToggleStatus(task)}
          disabled={updatingId === task.id}
        >
          Completed
          <img src={`${BASE}/icons/svg-114.svg`} alt="Check" style={{ width: '13px', height: '13px' }} />
        </button>
      );
    }
    return (
      <button
        className="btn-mark-complete"
        onClick={() => handleToggleStatus(task)}
        disabled={updatingId === task.id}
      >
        {updatingId === task.id ? 'Updating…' : 'Mark as Completed'}
      </button>
    );
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button
          className="toolbar-btn filter-btn"
          onClick={() => setShowFilters(!showFilters)}
          style={{ borderColor: showFilters ? 'var(--color-secondary)' : undefined }}
        >
          <img src={`${BASE}/icons/svg-109.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {showFilters && filterOptions && (
        <div className="filter-panel">
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-content">
            <div className="filter-section">
              <span className="filter-section-label">CLIENT</span>
              <div className="filter-options">
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedClients.size === 0}
                    onChange={() => setSelectedClients(new Set())}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {filterOptions.clients.map(client => (
                  <label key={client.id} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedClients.has(client.id)}
                      onChange={() => toggleClientFilter(client.id)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <span className="filter-section-label">PROJECT</span>
              <div className="filter-options">
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedProjects.size === 0}
                    onChange={() => setSelectedProjects(new Set())}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {filterOptions.projects.map(project => (
                  <label key={project.id} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedProjects.has(project.id)}
                      onChange={() => toggleProjectFilter(project.id)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section">
              <span className="filter-section-label">TASK</span>
              <div className="filter-options">
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedTaskTypes.size === 0}
                    onChange={() => setSelectedTaskTypes(new Set())}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {filterOptions.task_types.map(taskType => (
                  <label key={taskType} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedTaskTypes.has(taskType)}
                      onChange={() => toggleTaskTypeFilter(taskType)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={handleClearFilters}>
              Clear All
            </button>
            <button className="filter-apply-btn" onClick={handleApplyFilters}>
              Apply({getActiveFilterCount()})
            </button>
          </div>
        </div>
      )}
      {error ? (
        <div className="data-table-wrapper">
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button onClick={() => loadTasks(params)}>Retry</button>
          </div>
        </div>
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('client_name')}>
                    Client
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" style={{ width: '12px', height: '12px', transform: params.sort_by === 'client_name' && params.order === 'asc' ? 'rotate(180deg)' : 'none' }} />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('project_name')}>
                    Project
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" style={{ width: '12px', height: '12px', transform: params.sort_by === 'project_name' && params.order === 'asc' ? 'rotate(180deg)' : 'none' }} />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('step_name')}>
                    Step
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" style={{ width: '12px', height: '12px', transform: params.sort_by === 'step_name' && params.order === 'asc' ? 'rotate(180deg)' : 'none' }} />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('task_type')}>
                    Task
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" style={{ width: '12px', height: '12px', transform: params.sort_by === 'task_type' && params.order === 'asc' ? 'rotate(180deg)' : 'none' }} />
                  </button>
                </th>
                <th>Status</th>
                <th style={{ width: '40px' }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td><div className="loading-skeleton" style={{ height: '20px', width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: '20px', width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: '20px', width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: '20px', width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: '28px', width: '120px' }} /></td>
                    <td></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">No tasks pending</div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id}>
                    <td className="cell-client">{task.client_name}</td>
                    <td>{task.project_name}</td>
                    <td>{task.step_name}</td>
                    <td>
                      <div className="task-status">
                        <span className={`task-status-dot ${getTaskTypeClass(task.task_type)}`} />
                        <span className="task-status-text">{task.task_type}</span>
                      </div>
                    </td>
                    <td>
                      <div className="status-cell">
                        {renderStatusButton(task)}
                      </div>
                    </td>
                    <td></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      <div className="pagination">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {pagination.total_items} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {[...Array(Math.min(pagination.total_pages, 3))].map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`pagination-btn-number ${pagination.page === pageNum ? 'active' : ''}`}
                onClick={() => handlePageChange(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}