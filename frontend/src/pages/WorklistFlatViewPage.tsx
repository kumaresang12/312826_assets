import { useState, useEffect } from 'react';
import { BASE, get_worklist_tasks, update_worklist_task_status, get_worklist_filter_options } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, TaskStatus, FilterOptionsResponse } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

interface FilterState {
  clients: string[];
  projects: string[];
  taskTypes: string[];
}

export default function WorklistFlatViewPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({ clients: [], projects: [], taskTypes: [] });

  const loadFilterOptions = async () => {
    try {
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  };

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadTasks = async (params: WorklistTaskListParams) => {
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
  };

  useEffect(() => {
    const params: WorklistTaskListParams = {
      search: search || undefined,
      page,
      page_size: pageSize,
      sort_by: sortBy,
      order: sortOrder,
      view: 'flat',
      client_id: appliedFilters.clients.length === 1 ? appliedFilters.clients[0] : undefined,
      project_id: appliedFilters.projects.length === 1 ? appliedFilters.projects[0] : undefined,
      task_type: appliedFilters.taskTypes.length === 1 ? appliedFilters.taskTypes[0] as 'review' | 'approval' | 'input_required' : undefined
    };
    loadTasks(params);
  }, [search, page, pageSize, sortBy, sortOrder, appliedFilters]);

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
    const newStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    setUpdatingTaskId(task.id);
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'review': return 'var(--worklist-review)';
      case 'approval': return 'var(--worklist-approval)';
      case 'input_required': return 'var(--worklist-input-required)';
      default: return 'var(--worklist-review)';
    }
  };

  const getTaskTypeLabel = (type: string) => {
    switch (type) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      default: return type;
    }
  };

  const handleOpenFilterPanel = () => {
    setPendingFilters({ ...appliedFilters });
    setFilterPanelOpen(true);
  };

  const handleCloseFilterPanel = () => {
    setFilterPanelOpen(false);
  };

  const handleClearAllFilters = () => {
    setPendingFilters({ clients: [], projects: [], taskTypes: [] });
  };

  const handleApplyFilters = () => {
    setAppliedFilters({ ...pendingFilters });
    setPage(1);
    setFilterPanelOpen(false);
  };

  const toggleClientFilter = (clientId: string) => {
    setPendingFilters(prev => ({
      ...prev,
      clients: prev.clients.includes(clientId)
        ? prev.clients.filter(id => id !== clientId)
        : [...prev.clients, clientId]
    }));
  };

  const toggleProjectFilter = (projectId: string) => {
    setPendingFilters(prev => ({
      ...prev,
      projects: prev.projects.includes(projectId)
        ? prev.projects.filter(id => id !== projectId)
        : [...prev.projects, projectId]
    }));
  };

  const toggleTaskTypeFilter = (taskType: string) => {
    setPendingFilters(prev => ({
      ...prev,
      taskTypes: prev.taskTypes.includes(taskType)
        ? prev.taskTypes.filter(t => t !== taskType)
        : [...prev.taskTypes, taskType]
    }));
  };

  const isAllClientsSelected = pendingFilters.clients.length === 0;
  const isAllProjectsSelected = pendingFilters.projects.length === 0;
  const isAllTaskTypesSelected = pendingFilters.taskTypes.length === 0;

  const activeFilterCount = (appliedFilters.clients.length > 0 ? 1 : 0) +
    (appliedFilters.projects.length > 0 ? 1 : 0) +
    (appliedFilters.taskTypes.length > 0 ? 1 : 0);

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="worklist-page">
      <div className="worklist-container">
        <div className="worklist-header">
          <h1 className="worklist-title">My Worklist</h1>
          <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-toolbar">
          <div className="worklist-search-container">
            <div className="worklist-search-input">
              <img src={`${BASE}/icons/container-14.svg`} alt="search" className="worklist-search-icon" />
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="worklist-search-field"
              />
            </div>
          </div>
          <button className="worklist-filter-btn" onClick={handleOpenFilterPanel} style={{ border: filterPanelOpen || activeFilterCount > 0 ? '1px solid var(--color-dark-text)' : '1px solid var(--color-border-light)' }}>
            <img src={`${BASE}/icons/button-31.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="worklist-view-toggle">
            <button className="worklist-view-btn worklist-view-btn-active">
              <img src={`${BASE}/icons/button-78.svg`} alt="list" style={{ width: 16, height: 16 }} />
            </button>
            <div className="worklist-view-divider" />
            <button className="worklist-view-btn">
              <img src={`${BASE}/icons/button-79.svg`} alt="grid" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="worklist-table-container">
          {loading ? (
            <div className="worklist-loading">Loading tasks...</div>
          ) : error ? (
            <div className="worklist-error">{error}</div>
          ) : tasks.length === 0 ? (
            <div className="worklist-empty">No tasks found.</div>
          ) : (
            <table className="worklist-table">
              <thead>
                <tr>
                  <th className="worklist-th" onClick={() => handleSort('client_name')}>
                    <div className="worklist-th-content">
                      <span>Client</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="sort" className="worklist-sort-icon" />
                    </div>
                  </th>
                  <th className="worklist-th" onClick={() => handleSort('project_name')}>
                    <div className="worklist-th-content">
                      <span>Project</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="sort" className="worklist-sort-icon" />
                    </div>
                  </th>
                  <th className="worklist-th" onClick={() => handleSort('step_name')}>
                    <div className="worklist-th-content">
                      <span>Step</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="sort" className="worklist-sort-icon" />
                    </div>
                  </th>
                  <th className="worklist-th" onClick={() => handleSort('task_type')}>
                    <div className="worklist-th-content">
                      <span>Task</span>
                      <img src={`${BASE}/icons/button-80.svg`} alt="sort" className="worklist-sort-icon" />
                    </div>
                  </th>
                  <th className="worklist-th-status">Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id} className="worklist-tr">
                    <td className="worklist-td-client">{task.client_name}</td>
                    <td className="worklist-td-project">{task.project_name}</td>
                    <td className="worklist-td-step">{task.step_name}</td>
                    <td className="worklist-td-task">
                      <div className="worklist-task-type">
                        <span className="worklist-task-dot" style={{ backgroundColor: getTaskTypeColor(task.task_type) }} />
                        <span>{getTaskTypeLabel(task.task_type)}</span>
                      </div>
                    </td>
                    <td className="worklist-td-status">
                      {task.status === 'completed' ? (
                        <button
                          className="worklist-status-completed"
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTaskId === task.id}
                        >
                          <span>Completed</span>
                          <img src={`${BASE}/icons/container-15.svg`} alt="revert" style={{ width: 13, height: 13 }} />
                        </button>
                      ) : (
                        <button
                          className="worklist-status-pending"
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTaskId === task.id}
                        >
                          {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="worklist-pagination">
          <div className="worklist-pagination-info">
            <span className="worklist-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
            <div className="worklist-page-size">
              <span className="worklist-pagination-text">Results per page</span>
              <div className="worklist-page-size-select">
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  className="worklist-page-size-dropdown"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <img src={`${BASE}/icons/image-fill.svg`} alt="dropdown" className="worklist-dropdown-icon" />
              </div>
            </div>
          </div>
          <div className="worklist-pagination-controls">
            <button
              className="worklist-page-btn worklist-page-btn-nav"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <img src={`${BASE}/icons/button-94.svg`} alt="prev" style={{ width: 16, height: 16 }} />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`worklist-page-btn ${p === page ? 'worklist-page-btn-active' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="worklist-page-btn worklist-page-btn-nav"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <img src={`${BASE}/icons/button-95.svg`} alt="next" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
      </div>
      <div className="worklist-footer">
        <span>© 2026 Accenture. All rights reserved.</span>
      </div>
      <button className="worklist-fab">
        <img src={`${BASE}/icons/material.svg`} alt="AI Chat" style={{ width: 28, height: 28 }} />
      </button>
      {filterPanelOpen && (
        <div className="filter-panel-overlay" onClick={handleCloseFilterPanel}>
          <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-checkbox-group">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllClientsSelected}
                      onChange={() => setPendingFilters(prev => ({ ...prev, clients: [] }))}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={pendingFilters.clients.includes(client.id)}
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
                <div className="filter-checkbox-group">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllProjectsSelected}
                      onChange={() => setPendingFilters(prev => ({ ...prev, projects: [] }))}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={pendingFilters.projects.includes(project.id)}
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
                <div className="filter-checkbox-group">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={isAllTaskTypesSelected}
                      onChange={() => setPendingFilters(prev => ({ ...prev, taskTypes: [] }))}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={pendingFilters.taskTypes.includes('review')}
                      onChange={() => toggleTaskTypeFilter('review')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">Review</span>
                  </label>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={pendingFilters.taskTypes.includes('approval')}
                      onChange={() => toggleTaskTypeFilter('approval')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">Approval</span>
                  </label>
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={pendingFilters.taskTypes.includes('input_required')}
                      onChange={() => toggleTaskTypeFilter('input_required')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">Input Required</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({pendingFilters.clients.length + pendingFilters.projects.length + pendingFilters.taskTypes.length || (isAllClientsSelected && isAllProjectsSelected && isAllTaskTypesSelected ? 0 : pendingFilters.clients.length + pendingFilters.projects.length + pendingFilters.taskTypes.length)})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}