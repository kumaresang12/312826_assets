import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filter_options, update_worklist_task_status } from '../api-client';
import type { WorklistTaskResponse, WorklistTaskListParams, WorklistFilterOptionsResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<WorklistTaskListParams['sort_by']>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptionsResponse | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set());
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set());
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<Set<string>>(new Set());

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: WorklistTaskListParams = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        order: sortOrder,
        view: viewMode
      };
      if (search.trim()) params.search = search.trim();
      if (selectedClients.size > 0) params.client_id = Array.from(selectedClients);
      if (selectedProjects.size > 0) params.project_id = Array.from(selectedProjects);
      if (selectedTaskTypes.size > 0) params.task_type = Array.from(selectedTaskTypes) as ('Review' | 'Approval' | 'Input Required')[];
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, sortOrder, search, viewMode, selectedClients, selectedProjects, selectedTaskTypes]);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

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

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key as WorklistTaskListParams['sort_by']);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const openFilterPanel = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedTaskTypes(new Set(selectedTaskTypes));
    setIsFilterOpen(true);
  };

  const closeFilterPanel = () => {
    setIsFilterOpen(false);
  };

  const handleApplyFilters = () => {
    setSelectedClients(new Set(tempSelectedClients));
    setSelectedProjects(new Set(tempSelectedProjects));
    setSelectedTaskTypes(new Set(tempSelectedTaskTypes));
    setPage(1);
    setIsFilterOpen(false);
  };

  const handleClearAllFilters = () => {
    setTempSelectedClients(new Set());
    setTempSelectedProjects(new Set());
    setTempSelectedTaskTypes(new Set());
  };

  const toggleTempClient = (clientId: string) => {
    setTempSelectedClients(prev => {
      const next = new Set(prev);
      if (clientId === 'all') {
        return new Set();
      }
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleTempProject = (projectId: string) => {
    setTempSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectId === 'all') {
        return new Set();
      }
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleTempTaskType = (taskType: string) => {
    setTempSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'all') {
        return new Set();
      }
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
  };

  const getActiveFilterCount = () => {
    return tempSelectedClients.size + tempSelectedProjects.size + tempSelectedTaskTypes.size;
  };

  const columns: Column<WorklistTaskResponse>[] = [
    {
      key: 'client_name',
      header: 'Client',
      className: 'col-client',
      sortable: true,
      render: (value) => <span className="cell-client">{String(value)}</span>
    },
    {
      key: 'project_name',
      header: 'Project',
      className: 'col-project',
      sortable: true,
      render: (value) => <span className="cell-text">{String(value)}</span>
    },
    {
      key: 'step_name',
      header: 'Step',
      className: 'col-step',
      sortable: true,
      render: (value) => <span className="cell-text">{String(value)}</span>
    },
    {
      key: 'task_type',
      header: 'Task',
      className: 'col-task',
      sortable: true,
      render: (value) => {
        const taskType = String(value);
        let indicatorClass = 'review';
        if (taskType === 'Approval') indicatorClass = 'approval';
        else if (taskType === 'Input Required') indicatorClass = 'input-required';
        return (
          <div className="cell-task">
            <span className={`task-indicator ${indicatorClass}`} />
            <span className="task-label">{taskType}</span>
          </div>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      className: 'col-status',
      render: (_, row) => (
        <button
          className={`status-btn ${row.status}`}
          onClick={() => handleStatusToggle(row)}
          disabled={updatingTaskId === row.id}
        >
          {row.status === 'completed' ? (
            <>
              Completed
              <img src={`${BASE}/icons/svg-114.svg`} alt="" />
            </>
          ) : (
            updatingTaskId === row.id ? 'Updating...' : 'Mark as Completed'
          )}
        </button>
      )
    },
    {
      key: 'id',
      header: '',
      className: 'col-actions',
      render: () => null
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
      <div className="page-toolbar">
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
        <button className="filter-btn" type="button" onClick={openFilterPanel}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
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
            onClick={() => navigate('/worklist/grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable<WorklistTaskResponse>
        data={tasks}
        columns={columns}
        loading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
      />
      <div className="pagination-wrapper">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {totalItems} results
          </span>
          <div className="page-size-wrapper">
            <span className="pagination-text">Results per page</span>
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
        <div className="pagination-controls">
          <button
            className="pagination-btn nav"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {[...Array(Math.min(totalPages, 5))].map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`pagination-btn page ${page === pageNum ? 'active' : ''}`}
                onClick={() => setPage(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn nav"
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
      {isFilterOpen && (
        <div className="filter-overlay" onClick={closeFilterPanel}>
          <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-body">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.size === 0}
                      onChange={() => toggleTempClient('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.has(client.id)}
                        onChange={() => toggleTempClient(client.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-text">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.size === 0}
                      onChange={() => toggleTempProject('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.has(project.id)}
                        onChange={() => toggleTempProject(project.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-text">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.size === 0}
                      onChange={() => toggleTempTaskType('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-option-text">All</span>
                  </label>
                  {filterOptions?.task_types.map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.has(taskType)}
                        onChange={() => toggleTempTaskType(taskType)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-option-text">{taskType}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>
                Clear All
              </button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}