import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filters, complete_task } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, WorklistFiltersResponse } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status'>('client_name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grouped'>('table');
  const [pendingClients, setPendingClients] = useState<string[]>([]);
  const [pendingProjects, setPendingProjects] = useState<string[]>([]);
  const [pendingTaskTypes, setPendingTaskTypes] = useState<string[]>([]);
  const loadTasks = useCallback(async (params: WorklistTaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_worklist_tasks({
        search: params.search || undefined,
        client_id: params.client_id?.length ? params.client_id : undefined,
        project_id: params.project_id?.length ? params.project_id : undefined,
        task_type: params.task_type?.length ? params.task_type as ('Review' | 'Approval' | 'Input Required')[] : undefined,
        sort_by: params.sort_by || sortBy,
        order: params.order || sortOrder,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder, pagination.page, pagination.page_size]);
  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilters(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);
  useEffect(() => {
    loadTasks({});
    loadFilters();
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTasks({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: string) => {
    const newOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(key as typeof sortBy);
    setSortOrder(newOrder);
    loadTasks({ sort_by: key as typeof sortBy, order: newOrder, page: 1 });
  };
  const handleOpenFilterPanel = () => {
    setPendingClients([...selectedClients]);
    setPendingProjects([...selectedProjects]);
    setPendingTaskTypes([...selectedTaskTypes]);
    setIsFilterOpen(true);
  };
  const handleApplyFilters = () => {
    setSelectedClients([...pendingClients]);
    setSelectedProjects([...pendingProjects]);
    setSelectedTaskTypes([...pendingTaskTypes]);
    loadTasks({
      search,
      client_id: pendingClients,
      project_id: pendingProjects,
      task_type: pendingTaskTypes as ('Review' | 'Approval' | 'Input Required')[],
      page: 1,
    });
    setIsFilterOpen(false);
  };
  const handleClearFilters = () => {
    setPendingClients([]);
    setPendingProjects([]);
    setPendingTaskTypes([]);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    loadTasks({ page_size: newSize, page: 1 });
  };
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    loadTasks({ page: newPage });
  };
  const handleCompleteTask = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: 'Completed' as const } : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const handleViewToggle = (mode: 'table' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    }
  };
  const togglePendingClientFilter = (id: string) => {
    setPendingClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };
  const togglePendingProjectFilter = (id: string) => {
    setPendingProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };
  const togglePendingTaskTypeFilter = (type: string) => {
    setPendingTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };
  const getTaskTypeDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const activeFilterCount = pendingClients.length + pendingProjects.length + pendingTaskTypes.length;
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="filter-button" onClick={handleOpenFilterPanel} type="button" style={{ borderColor: isFilterOpen ? 'var(--color-secondary)' : undefined }}>
          <img src={`${BASE}/icons/svg-51.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => handleViewToggle('table')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-49.svg`} alt="Table view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => handleViewToggle('grouped')}
            type="button"
          >
            <img src={`${BASE}/icons/svg-50.svg`} alt="Grouped view" />
          </button>
        </div>
        {isFilterOpen && (
          <>
            <div className="filter-panel-overlay" onClick={() => setIsFilterOpen(false)} />
            <div className="filter-panel-dropdown">
              <div className="filter-panel-dropdown-header">
                <span className="filter-panel-dropdown-title">Filters</span>
              </div>
              <div className="filter-panel-dropdown-body">
                <div className="filter-column">
                  <div className="filter-column-title">CLIENT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="client-all"
                        checked={pendingClients.length === 0}
                        onChange={() => setPendingClients([])}
                      />
                      <label htmlFor="client-all">All</label>
                    </div>
                    {filters?.clients.map((client) => (
                      <div key={client.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`client-${client.id}`}
                          checked={pendingClients.includes(client.id)}
                          onChange={() => togglePendingClientFilter(client.id)}
                        />
                        <label htmlFor={`client-${client.id}`}>{client.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">PROJECT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="project-all"
                        checked={pendingProjects.length === 0}
                        onChange={() => setPendingProjects([])}
                      />
                      <label htmlFor="project-all">All</label>
                    </div>
                    {filters?.projects.map((project) => (
                      <div key={project.id} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`project-${project.id}`}
                          checked={pendingProjects.includes(project.id)}
                          onChange={() => togglePendingProjectFilter(project.id)}
                        />
                        <label htmlFor={`project-${project.id}`}>{project.name}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">TASK</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        id="task-all"
                        checked={pendingTaskTypes.length === 0}
                        onChange={() => setPendingTaskTypes([])}
                      />
                      <label htmlFor="task-all">All</label>
                    </div>
                    {filters?.task_types.map((type) => (
                      <div key={type} className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          id={`type-${type}`}
                          checked={pendingTaskTypes.includes(type)}
                          onChange={() => togglePendingTaskTypeFilter(type)}
                        />
                        <label htmlFor={`type-${type}`}>{type}</label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="filter-panel-dropdown-footer">
                <button className="btn-clear-all" onClick={handleClearFilters} type="button">Clear All</button>
                <button className="btn-apply-dropdown" onClick={handleApplyFilters} type="button">
                  Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {loading && <div className="loading-state">Loading tasks...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && tasks.length === 0 && (
        <div className="empty-state">
          <p>No tasks found.</p>
        </div>
      )}
      {!loading && !error && tasks.length > 0 && (
        <>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <div className="th-content" onClick={() => handleSort('client_name')}>
                      <span>Client</span>
                      <img src={`${BASE}/icons/svg-51.svg`} alt="" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('project_name')}>
                      <span>Project</span>
                      <img src={`${BASE}/icons/svg-51.svg`} alt="" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('step_name')}>
                      <span>Step</span>
                      <img src={`${BASE}/icons/svg-51.svg`} alt="" />
                    </div>
                  </th>
                  <th>
                    <div className="th-content" onClick={() => handleSort('task_name')}>
                      <span>Task</span>
                      <img src={`${BASE}/icons/svg-51.svg`} alt="" />
                    </div>
                  </th>
                  <th><span>Status</span></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.task_id}>
                    <td><span className="client-name">{task.client_name}</span></td>
                    <td><span className="project-name">{task.project_name}</span></td>
                    <td><span className="step-name">{task.step_name}</span></td>
                    <td>
                      <div className="task-type-cell">
                        <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                        <span className="task-type-text">{task.task_type}</span>
                      </div>
                    </td>
                    <td>
                      <div className="status-cell">
                        {task.status === 'Completed' ? (
                          <button className="btn-completed" type="button">
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-56.svg`} alt="" />
                          </button>
                        ) : (
                          <button
                            className="btn-mark-complete"
                            onClick={() => handleCompleteTask(task.task_id)}
                            disabled={completingTask === task.task_id}
                            type="button"
                          >
                            {completingTask === task.task_id ? 'Completing...' : 'Mark as Completed'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="showing-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <span className="page-size-label">Results per page</span>
              <select
                className="page-size-select"
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                type="button"
              >
                <img src={`${BASE}/icons/svg-67.svg`} alt="Previous" />
              </button>
              {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 5).map((pageNum) => (
                <button
                  key={pageNum}
                  className={`pagination-btn ${pagination.page === pageNum ? 'active' : ''}`}
                  onClick={() => handlePageChange(pageNum)}
                  type="button"
                >
                  {pageNum}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
                type="button"
              >
                <img src={`${BASE}/icons/svg-68.svg`} alt="Next" />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}