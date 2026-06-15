import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist, toggle_task_completion, get_worklist_filter_options } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { WorklistTask, WorklistListParams, TaskType, TaskStatus, WorklistFilterOptions } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistListParams['sort_by']>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set());
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set());
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<Set<string>>(new Set());

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options', e);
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
        order: sortOrder
      };
      if (search) params.search = search;
      const res = await get_worklist(params);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, sortOrder, search]);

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
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: keyof WorklistTask) => {
    const sortMap: Record<string, WorklistListParams['sort_by']> = {
      client_name: 'client_name',
      project_name: 'project_name',
      step_name: 'step_name',
      task_type: 'task_type'
    };
    const newSortBy = sortMap[key as string];
    if (newSortBy) {
      if (sortBy === newSortBy) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setSortBy(newSortBy);
        setSortOrder('asc');
      }
      setPage(1);
    }
  };

  const handleToggleCompletion = async (task: WorklistTask) => {
    setUpdatingTask(task.id);
    const newStatus = task.status === 'pending';
    try {
      await toggle_task_completion(task.id, { completed: newStatus });
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, status: newStatus ? 'completed' : 'pending' as TaskStatus } : t
        )
      );
      setToast(newStatus ? 'Task marked as completed' : 'Task reverted to pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const getTaskIndicatorClass = (taskType: TaskType) => {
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

  const handleOpenFilterPanel = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedTaskTypes(new Set(selectedTaskTypes));
    setShowFilterPanel(true);
  };

  const handleCloseFilterPanel = () => {
    setShowFilterPanel(false);
  };

  const handleClearAllFilters = () => {
    setTempSelectedClients(new Set());
    setTempSelectedProjects(new Set());
    setTempSelectedTaskTypes(new Set());
  };

  const handleApplyFilters = () => {
    setSelectedClients(new Set(tempSelectedClients));
    setSelectedProjects(new Set(tempSelectedProjects));
    setSelectedTaskTypes(new Set(tempSelectedTaskTypes));
    setShowFilterPanel(false);
    setPage(1);
  };

  const toggleClientFilter = (clientId: string) => {
    const next = new Set(tempSelectedClients);
    if (clientId === 'all') {
      if (tempSelectedClients.size === 0) {
        setTempSelectedClients(new Set());
      } else {
        setTempSelectedClients(new Set());
      }
      return;
    }
    if (next.has(clientId)) next.delete(clientId);
    else next.add(clientId);
    setTempSelectedClients(next);
  };

  const toggleProjectFilter = (projectId: string) => {
    const next = new Set(tempSelectedProjects);
    if (projectId === 'all') {
      if (tempSelectedProjects.size === 0) {
        setTempSelectedProjects(new Set());
      } else {
        setTempSelectedProjects(new Set());
      }
      return;
    }
    if (next.has(projectId)) next.delete(projectId);
    else next.add(projectId);
    setTempSelectedProjects(next);
  };

  const toggleTaskTypeFilter = (taskType: string) => {
    const next = new Set(tempSelectedTaskTypes);
    if (taskType === 'all') {
      if (tempSelectedTaskTypes.size === 0) {
        setTempSelectedTaskTypes(new Set());
      } else {
        setTempSelectedTaskTypes(new Set());
      }
      return;
    }
    if (next.has(taskType)) next.delete(taskType);
    else next.add(taskType);
    setTempSelectedTaskTypes(next);
  };

  const getActiveFilterCount = () => {
    return tempSelectedClients.size + tempSelectedProjects.size + tempSelectedTaskTypes.size;
  };

  const columns: Column<WorklistTask>[] = [
    {
      key: 'client_name',
      header: 'Client',
      className: 'col-client',
      render: (_, row) => <span className="cell-client">{row.client_name}</span>
    },
    {
      key: 'project_name',
      header: 'Project',
      className: 'col-project',
      render: (_, row) => <span className="cell-project">{row.project_name}</span>
    },
    {
      key: 'step_name',
      header: 'Step',
      className: 'col-step',
      render: (_, row) => <span className="cell-step">{row.step_name}</span>
    },
    {
      key: 'task_type',
      header: 'Task',
      className: 'col-task',
      render: (_, row) => (
        <div className="cell-task">
          <span className={`task-indicator ${getTaskIndicatorClass(row.task_type)}`} />
          <span className="task-label">{row.task_type}</span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      className: 'col-status',
      render: (_, row) => (
        <button
          className={`status-btn ${row.status}`}
          onClick={() => handleToggleCompletion(row)}
          disabled={updatingTask === row.id}
        >
          {row.status === 'completed' ? (
            <>
              Completed
              <img src={`${BASE}/icons/svg-114.svg`} alt="" style={{ width: 13, height: 13 }} />
            </>
          ) : (
            updatingTask === row.id ? 'Updating...' : 'Mark as Completed'
          )}
        </button>
      )
    }
  ];

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            defaultValue={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={handleOpenFilterPanel} style={{ borderColor: showFilterPanel ? 'var(--color-secondary)' : undefined }}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className="view-toggle-btn"
            onClick={() => navigate('/worklist/grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        {error ? (
          <div className="error-state">
            <span className="error-state-text">Unable to load tasks. Please try again.</span>
            <button className="retry-btn" onClick={loadTasks}>Retry</button>
          </div>
        ) : (
          <>
            <DataTable<WorklistTask>
              data={tasks}
              columns={columns}
              loading={loading}
              onSort={handleSort}
              sortKey={sortBy as keyof WorklistTask}
              sortOrder={sortOrder}
            />
            <div className="pagination-wrapper">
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
                  <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`pagination-btn${p === page ? ' active' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    <span>{p}</span>
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
                </button>
              </div>
            </div>
          </>
        )}
        {showFilterPanel && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-title">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.size === 0}
                      onChange={() => toggleClientFilter('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.clients.map((client) => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.has(client.id)}
                        onChange={() => toggleClientFilter(client.id)}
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
                      checked={tempSelectedProjects.size === 0}
                      onChange={() => toggleProjectFilter('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.projects.map((project) => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.has(project.id)}
                        onChange={() => toggleProjectFilter(project.id)}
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
                      checked={tempSelectedTaskTypes.size === 0}
                      onChange={() => toggleTaskTypeFilter('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-label">All</span>
                  </label>
                  {filterOptions?.task_types.map((taskType) => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.has(taskType)}
                        onChange={() => toggleTaskTypeFilter(taskType)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}