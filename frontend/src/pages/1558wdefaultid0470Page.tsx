import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filter_options, update_worklist_task_status } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, WorklistFilterOptions, TaskType, TaskStatus } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

export default function WorklistPage() {
  const navigate = useNavigate();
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
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptions | null>(null);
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
      setTasks(response.tasks);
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
      const options = await get_worklist_filter_options();
      setFilterOptions(options);
    } catch {
      setFilterOptions(null);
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
  }, [sortBy, order, page, pageSize, selectedClients, selectedProjects, selectedTaskTypes, loadTasks]);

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
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
    setPage(1);
  };

  const handleStatusToggle = async (task: WorklistTask) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
    try {
      await update_worklist_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast(newStatus === 'Completed' ? 'Task marked as completed' : 'Task reverted to pending');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const getTaskIndicatorClass = (taskType: TaskType) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const handleOpenFilterPanel = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setFilterPanelOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    setPage(1);
    setFilterPanelOpen(false);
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

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (error) {
    return (
      <div className="page-container">
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadTasks({ search, sort_by: sortBy, order, page, page_size: pageSize })}>Retry</button>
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
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn" onClick={handleOpenFilterPanel} style={{ borderColor: filterPanelOpen ? 'var(--color-secondary)' : undefined }}>
          <img src={`${BASE}/icons/material.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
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
      <div className="worklist-table-wrapper">
        <div className="worklist-table-container">
          <table className="worklist-table">
            <thead className="worklist-table-header">
              <tr>
                <th style={{ width: 265 }}>
                  <div className="column-header" onClick={() => handleSort('client_name')}>
                    <span>Client</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th style={{ width: 265 }}>
                  <div className="column-header" onClick={() => handleSort('project_name')}>
                    <span>Project</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th style={{ width: 221 }}>
                  <div className="column-header" onClick={() => handleSort('step_name')}>
                    <span>Step</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th style={{ width: 220 }}>
                  <div className="column-header" onClick={() => handleSort('task_type')}>
                    <span>Task</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th style={{ width: 160 }}>Status</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                  <tr key={i} className="worklist-table-row">
                    <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '80%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, width: '50%' }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 28, width: 120 }} /></td>
                    <td></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">No tasks pending.</div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id} className="worklist-table-row">
                    <td className="cell-client">{task.client_name}</td>
                    <td className="cell-project">{task.project_name}</td>
                    <td className="cell-step">{task.step_name}</td>
                    <td>
                      <div className="cell-task">
                        <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                        <span className="task-label">{task.task_type}</span>
                      </div>
                    </td>
                    <td>
                      {task.status === 'Completed' ? (
                        <button
                          className="status-btn completed"
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTask === task.id}
                        >
                          <span>Completed</span>
                          <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
                        </button>
                      ) : (
                        <button
                          className="status-btn pending"
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTask === task.id}
                        >
                          {updatingTask === task.id ? 'Updating…' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                    <td></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filterPanelOpen && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.length === 0}
                      onChange={() => toggleTempClient('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.includes(client.id)}
                        onChange={() => toggleTempClient(client.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{client.name}</span>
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
                      checked={tempSelectedProjects.length === 0}
                      onChange={() => toggleTempProject('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.includes(project.id)}
                        onChange={() => toggleTempProject(project.id)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{project.name}</span>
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
                      checked={tempSelectedTaskTypes.length === 0}
                      onChange={() => toggleTempTaskType('all')}
                    />
                    <span className="filter-checkbox-custom" />
                    <span>All</span>
                  </label>
                  {(['Review', 'Approval', 'Input Required'] as TaskType[]).map(taskType => (
                    <label key={taskType} className="filter-option">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.includes(taskType)}
                        onChange={() => toggleTempTaskType(taskType)}
                      />
                      <span className="filter-checkbox-custom" />
                      <span>{taskType}</span>
                    </label>
                  ))}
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
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {totalItems} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}