import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_worklist_tasks, update_worklist_task_status, get_clients, get_projects, BASE } from '../api-client';
import type { WorklistTaskResponse, WorklistTaskListParams, SortBy, Order, TaskStatus, ClientResponse, ProjectResponse, TaskType } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('assigned_at');
  const [order, setOrder] = useState<Order>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<TaskType[]>([]);

  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        get_clients(),
        get_projects()
      ]);
      setClients(clientsRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    loadTasks({
      search,
      sort_by: sortBy,
      order,
      page,
      page_size: pageSize,
      client_id: selectedClients.length > 0 ? selectedClients : undefined,
      project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
      task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
    });
  }, [loadTasks, sortBy, order, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadTasks({
        search,
        sort_by: sortBy,
        order,
        page: 1,
        page_size: pageSize,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
      });
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({
        search,
        sort_by: sortBy,
        order,
        page,
        page_size: pageSize,
        client_id: selectedClients.length > 0 ? selectedClients : undefined,
        project_id: selectedProjects.length > 0 ? selectedProjects : undefined,
        task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks, search, sortBy, order, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes]);

  const handleSort = (field: SortBy) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTaskResponse) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast({ message: newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getTaskIndicatorClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  const renderSortableHeader = (label: string, field: SortBy) => (
    <div className="sortable-header" onClick={() => handleSort(field)}>
      <span>{label}</span>
      <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
    </div>
  );

  const handleOpenFilter = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setShowFilterPanel(true);
  };

  const handleCloseFilter = () => {
    setShowFilterPanel(false);
  };

  const handleApplyFilters = () => {
    setSelectedClients(tempSelectedClients);
    setSelectedProjects(tempSelectedProjects);
    setSelectedTaskTypes(tempSelectedTaskTypes);
    setPage(1);
    setShowFilterPanel(false);
  };

  const handleClearAllFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };

  const toggleTempClient = (clientId: string) => {
    if (clientId === 'all') {
      setTempSelectedClients([]);
    } else {
      setTempSelectedClients(prev =>
        prev.includes(clientId) ? prev.filter(c => c !== clientId) : [...prev, clientId]
      );
    }
  };

  const toggleTempProject = (projectId: string) => {
    if (projectId === 'all') {
      setTempSelectedProjects([]);
    } else {
      setTempSelectedProjects(prev =>
        prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]
      );
    }
  };

  const toggleTempTaskType = (taskType: TaskType | 'all') => {
    if (taskType === 'all') {
      setTempSelectedTaskTypes([]);
    } else {
      setTempSelectedTaskTypes(prev =>
        prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
      );
    }
  };

  const activeFilterCount = selectedClients.length + selectedProjects.length + selectedTaskTypes.length;

  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    }
  };

  if (error) {
    return (
      <div className="worklist-page">
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button className="retry-btn" onClick={() => loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize })}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={handleOpenFilter}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => handleViewToggle('flat')}>
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider"></div>
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewToggle('grouped')}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped view" />
          </button>
        </div>
      </div>
      <div className="worklist-table-container">
        <table className="worklist-table">
          <thead className="worklist-table-header">
            <tr>
              <th className="col-client">{renderSortableHeader('Client', 'client_name')}</th>
              <th className="col-project">{renderSortableHeader('Project', 'project_name')}</th>
              <th className="col-step">{renderSortableHeader('Step', 'step_name')}</th>
              <th className="col-task">{renderSortableHeader('Task', 'task_type')}</th>
              <th className="col-status">Status</th>
              <th className="col-actions"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <tr key={i}>
                  <td><div className="loading-skeleton"></div></td>
                  <td><div className="loading-skeleton"></div></td>
                  <td><div className="loading-skeleton"></div></td>
                  <td><div className="loading-skeleton"></div></td>
                  <td><div className="loading-skeleton"></div></td>
                  <td><div className="loading-skeleton" style={{ width: 32 }}></div></td>
                </tr>
              ))
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">No tasks pending</div>
                </td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr key={task.id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td className="cell-text">{task.project_name}</td>
                  <td className="cell-text">{task.step_name}</td>
                  <td>
                    <div className="cell-task">
                      <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`}></span>
                      <span className="task-label">{task.task_type}</span>
                    </div>
                  </td>
                  <td>
                    <button
                      className={`status-btn ${task.status}`}
                      onClick={() => handleStatusToggle(task)}
                      disabled={updatingTask === task.id}
                    >
                      {task.status === 'completed' ? (
                        <>
                          <span>Completed</span>
                          <img src={`${BASE}/icons/svg-114.svg`} alt="" className="status-btn-icon" />
                        </>
                      ) : (
                        <span>{updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                      )}
                    </button>
                  </td>
                  <td></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="worklist-pagination">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
          <div className="page-size-container">
            <span className="pagination-text">Results per page</span>
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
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
            <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
          </button>
          {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`pagination-page-btn ${page === pageNum ? 'active' : ''}`}
                onClick={() => setPage(pageNum)}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            className="pagination-btn"
            disabled={page === totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
          </button>
        </div>
      </div>
      {showFilterPanel && (
        <div className="filter-overlay" onClick={handleCloseFilter}>
          <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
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
                      checked={tempSelectedClients.length === 0}
                      onChange={() => toggleTempClient('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">All</span>
                  </label>
                  {clients.map(client => (
                    <label key={client.id} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(client.id)}
                        onChange={() => toggleTempClient(client.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span className="filter-option-text">{client.name}</span>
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
                      checked={tempSelectedProjects.length === 0}
                      onChange={() => toggleTempProject('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">All</span>
                  </label>
                  {projects.map(project => (
                    <label key={project.id} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(project.id)}
                        onChange={() => toggleTempProject(project.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span className="filter-option-text">{project.name}</span>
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
                      checked={tempSelectedTaskTypes.length === 0}
                      onChange={() => toggleTempTaskType('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">All</span>
                  </label>
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.includes('Review')}
                      onChange={() => toggleTempTaskType('Review')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">Review</span>
                  </label>
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.includes('Approval')}
                      onChange={() => toggleTempTaskType('Approval')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">Approval</span>
                  </label>
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.includes('Input Required')}
                      onChange={() => toggleTempTaskType('Input Required')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-option-text">Input Required</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length || activeFilterCount || 2})
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}