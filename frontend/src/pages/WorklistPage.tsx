import { useState, useEffect, useCallback } from 'react';
import { BASE, get_tasks, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskFilterOptions, TaskType } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>([]);
  const [clientAll, setClientAll] = useState(true);
  const [projectAll, setProjectAll] = useState(true);
  const [taskAll, setTaskAll] = useState(true);
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const opts = await get_task_filter_options();
        setFilterOptions(opts);
      } catch (e) {
        console.error(e);
      }
    };
    loadFilterOptions();
  }, []);
  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: TaskListParams = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        order,
      };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (!clientAll && selectedClients.length > 0) {
        params.client_id = selectedClients;
      }
      if (!projectAll && selectedProjects.length > 0) {
        params.project_id = selectedProjects;
      }
      if (!taskAll && selectedTaskTypes.length > 0) {
        params.task_type = selectedTaskTypes;
      }
      const res: TaskListResponse = await get_tasks(params);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, order, search, clientAll, selectedClients, projectAll, selectedProjects, taskAll, selectedTaskTypes]);
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks();
    }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
    setPage(1);
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleClientToggle = (clientId: string) => {
    setClientAll(false);
    setSelectedClients(prev => 
      prev.includes(clientId) ? prev.filter(c => c !== clientId) : [...prev, clientId]
    );
  };
  const handleProjectToggle = (projectId: string) => {
    setProjectAll(false);
    setSelectedProjects(prev => 
      prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]
    );
  };
  const handleTaskTypeToggle = (taskType: TaskType) => {
    setTaskAll(false);
    setSelectedTaskTypes(prev => 
      prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
    );
  };
  const handleClientAllToggle = () => {
    setClientAll(true);
    setSelectedClients([]);
  };
  const handleProjectAllToggle = () => {
    setProjectAll(true);
    setSelectedProjects([]);
  };
  const handleTaskAllToggle = () => {
    setTaskAll(true);
    setSelectedTaskTypes([]);
  };
  const handleClearAll = () => {
    setClientAll(true);
    setProjectAll(true);
    setTaskAll(true);
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAll && selectedClients.length > 0) count += selectedClients.length;
    if (!projectAll && selectedProjects.length > 0) count += selectedProjects.length;
    if (!taskAll && selectedTaskTypes.length > 0) count += selectedTaskTypes.length;
    return count;
  };
  const handleApplyFilters = () => {
    setPage(1);
    setShowFilterPanel(false);
  };
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const activeFilterCount = getActiveFilterCount();
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search">
          <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="worklist-search-icon" />
          <input
            type="text"
            className="worklist-search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button 
          className={`worklist-filter-btn ${showFilterPanel ? 'active' : ''}`} 
          onClick={() => setShowFilterPanel(!showFilterPanel)}
        >
          <img src={`${BASE}/icons/material.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="worklist-view-toggle">
          <button
            className={`worklist-view-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List view" />
          </button>
          <div className="worklist-view-divider" />
          <button
            className={`worklist-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="worklist-table-container">
          {loading ? (
            <div className="worklist-loading">Loading...</div>
          ) : error ? (
            <div className="worklist-empty">{error}</div>
          ) : tasks.length === 0 ? (
            <div className="worklist-empty">No tasks found.</div>
          ) : (
            <table className="worklist-table">
              <thead className="worklist-table-header">
                <tr>
                  <th>
                    <div className="worklist-th-sortable" onClick={() => handleSort('client_name')}>
                      <span>Client</span>
                      <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                    </div>
                  </th>
                  <th>
                    <div className="worklist-th-sortable" onClick={() => handleSort('project_name')}>
                      <span>Project</span>
                      <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                    </div>
                  </th>
                  <th>
                    <div className="worklist-th-sortable" onClick={() => handleSort('step_name')}>
                      <span>Step</span>
                      <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                    </div>
                  </th>
                  <th>
                    <div className="worklist-th-sortable" onClick={() => handleSort('task_type')}>
                      <span>Task</span>
                      <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                    </div>
                  </th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id}>
                    <td>{task.client_name}</td>
                    <td>{task.project_name}</td>
                    <td>{task.step_name}</td>
                    <td>
                      <div className="worklist-task-type">
                        <span className={`worklist-task-dot ${getTaskDotClass(task.task_type)}`} />
                        <span>{task.task_type}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        className={`worklist-status-btn ${task.status}`}
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTask === task.id}
                      >
                        {task.status === 'completed' ? (
                          <>
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
                          </>
                        ) : (
                          <span>{updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}</span>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {showFilterPanel && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <label className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={clientAll} 
                    onChange={handleClientAllToggle}
                  />
                  <span className="filter-checkbox-custom"></span>
                  <span className="filter-checkbox-label">All</span>
                </label>
                {filterOptions?.clients.map(client => (
                  <label key={client.id} className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={!clientAll && selectedClients.includes(client.id)}
                      onChange={() => handleClientToggle(client.id)}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">{client.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <label className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={projectAll} 
                    onChange={handleProjectAllToggle}
                  />
                  <span className="filter-checkbox-custom"></span>
                  <span className="filter-checkbox-label">All</span>
                </label>
                {filterOptions?.projects.map(project => (
                  <label key={project.id} className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={!projectAll && selectedProjects.includes(project.id)}
                      onChange={() => handleProjectToggle(project.id)}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">{project.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <label className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={taskAll} 
                    onChange={handleTaskAllToggle}
                  />
                  <span className="filter-checkbox-custom"></span>
                  <span className="filter-checkbox-label">All</span>
                </label>
                {TASK_TYPE_OPTIONS.map(taskType => (
                  <label key={taskType} className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={!taskAll && selectedTaskTypes.includes(taskType)}
                      onChange={() => handleTaskTypeToggle(taskType)}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">{taskType}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      {!loading && !error && tasks.length > 0 && (
        <div className="worklist-pagination">
          <div className="worklist-pagination-info">
            <span className="worklist-pagination-text">
              Showing {startItem}–{endItem} of {totalItems} results
            </span>
            <div className="worklist-pagination-select">
              <span>Results per page</span>
              <div className="worklist-page-size" onClick={() => handlePageSizeChange(pageSize === 10 ? 20 : 10)}>
                <span>{pageSize}</span>
                <img src={`${BASE}/icons/image.svg`} alt="Dropdown" />
              </div>
            </div>
          </div>
          <div className="worklist-pagination-controls">
            <button
              className="worklist-page-btn nav"
              disabled={page === 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
            </button>
            {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`worklist-page-btn number ${page === p ? 'active' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              className="worklist-page-btn nav"
              disabled={page === totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}