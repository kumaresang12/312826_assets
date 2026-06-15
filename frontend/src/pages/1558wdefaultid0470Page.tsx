import { useState, useEffect, useCallback } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_worklist_tasks, get_worklist_filter_options, update_worklist_task_status, BASE } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, WorklistFilterOptions } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTaskListParams['sort_by']>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<string[]>([]);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistTaskListParams = {
        search: search || undefined,
        client_id: selectedClients.length === 1 ? selectedClients[0] : undefined,
        project_id: selectedProjects.length === 1 ? selectedProjects[0] : undefined,
        task_type: selectedTaskTypes.length === 1 ? selectedTaskTypes[0] as WorklistTaskListParams['task_type'] : undefined,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize,
        view: viewMode,
      };
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortOrder, page, pageSize, viewMode, selectedClients, selectedProjects, selectedTaskTypes]);

  useEffect(() => {
    loadTasks();
    const interval = setInterval(loadTasks, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key as WorklistTaskListParams['sort_by']);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    const newStatus: TaskStatus = task.status === 'Mark as Completed' ? 'Completed' : 'Mark as Completed';
    setUpdatingTaskId(task.id);
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const openFilterPanel = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setFilterPanelOpen(true);
  };

  const closeFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleClientToggle = (clientId: string) => {
    setTempSelectedClients(prev =>
      prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]
    );
  };

  const handleProjectToggle = (projectId: string) => {
    setTempSelectedProjects(prev =>
      prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]
    );
  };

  const handleTaskTypeToggle = (taskType: string) => {
    setTempSelectedTaskTypes(prev =>
      prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
    );
  };

  const handleClientAllToggle = () => {
    if (filterOptions && tempSelectedClients.length === filterOptions.clients.length) {
      setTempSelectedClients([]);
    } else if (filterOptions) {
      setTempSelectedClients(filterOptions.clients.map(c => c.id));
    }
  };

  const handleProjectAllToggle = () => {
    if (filterOptions && tempSelectedProjects.length === filterOptions.projects.length) {
      setTempSelectedProjects([]);
    } else if (filterOptions) {
      setTempSelectedProjects(filterOptions.projects.map(p => p.id));
    }
  };

  const handleTaskTypeAllToggle = () => {
    if (filterOptions && tempSelectedTaskTypes.length === filterOptions.task_types.length) {
      setTempSelectedTaskTypes([]);
    } else if (filterOptions) {
      setTempSelectedTaskTypes([...filterOptions.task_types]);
    }
  };

  const handleClearAll = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };

  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setPage(1);
    setFilterPanelOpen(false);
  };

  const getActiveFilterCount = () => {
    return tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  };

  const columns: Column<WorklistTask>[] = [
    {
      key: 'client_name',
      header: 'Client',
      sortable: true,
    },
    {
      key: 'project_name',
      header: 'Project',
      sortable: true,
    },
    {
      key: 'step_name',
      header: 'Step',
      sortable: true,
    },
    {
      key: 'task_type',
      header: 'Task',
      sortable: true,
      render: (value) => {
        const taskType = value as string;
        let dotClass = 'review';
        if (taskType === 'Approval') dotClass = 'approval';
        if (taskType === 'Input Required') dotClass = 'input-required';
        return (
          <div className="task-type-cell">
            <span className={`task-type-dot ${dotClass}`} />
            <span className="task-type-text">{taskType}</span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <button
          className={`status-btn ${row.status === 'Completed' ? 'completed' : 'mark-completed'}`}
          onClick={() => handleStatusToggle(row)}
          disabled={updatingTaskId === row.id}
        >
          {updatingTaskId === row.id ? 'Updating…' : row.status === 'Completed' ? (
            <>
              Completed
              <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
            </>
          ) : 'Mark as Completed'}
        </button>
      ),
    },
  ];

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="page-toolbar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-input-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="filter-btn-wrapper">
          <button className="filter-btn" onClick={openFilterPanel}>
            <img src={`${BASE}/icons/svg-109.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          {filterPanelOpen && (
            <div className="filter-panel">
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-content">
                <div className="filter-column">
                  <div className="filter-column-header">CLIENT</div>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={filterOptions ? tempSelectedClients.length === filterOptions.clients.length : false}
                      onChange={handleClientAllToggle}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(client.id)}
                        onChange={() => handleClientToggle(client.id)}
                      />
                      <span className="filter-checkbox-label">{client.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-header">PROJECT</div>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={filterOptions ? tempSelectedProjects.length === filterOptions.projects.length : false}
                      onChange={handleProjectAllToggle}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(project.id)}
                        onChange={() => handleProjectToggle(project.id)}
                      />
                      <span className="filter-checkbox-label">{project.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-header">TASK</div>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={filterOptions ? tempSelectedTaskTypes.length === filterOptions.task_types.length : false}
                      onChange={handleTaskTypeAllToggle}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.includes(taskType)}
                        onChange={() => handleTaskTypeToggle(taskType)}
                      />
                      <span className="filter-checkbox-label">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>
                  Apply({getActiveFilterCount()})
                </button>
              </div>
            </div>
          )}
          {filterPanelOpen && <div className="filter-panel-backdrop" onClick={closeFilterPanel} />}
        </div>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => { setViewMode('flat'); setPage(1); }}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => { setViewMode('grouped'); setPage(1); }}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <p className="error-state-text">Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={loadTasks}>Retry</button>
        </div>
      ) : (
        <>
          <DataTable
            data={tasks}
            columns={columns}
            loading={loading}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
          />
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {totalItems > 0 ? startItem : 0}–{endItem} of {totalItems} results
              </span>
              <div className="pagination-per-page">
                <span className="pagination-text">Results per page</span>
                <select className="pagination-select" value={pageSize} onChange={handlePageSizeChange}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
              >
                <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`pagination-btn ${page === p ? 'active' : ''}`}
                  onClick={() => handlePageChange(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
              >
                <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}