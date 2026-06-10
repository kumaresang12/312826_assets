import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task, TaskListParams, TaskFilterOptions } from '../types';
import { get_tasks, get_task_filter_options, update_task_status } from '../api-client';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const [sortField, setSortField] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAll, setClientAll] = useState(true);
  const [projectAll, setProjectAll] = useState(true);
  const [taskAll, setTaskAll] = useState(true);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setPagination(res.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_task_filter_options();
      setFilterOptions(opts);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);
  useEffect(() => {
    loadTasks(filters);
    loadFilterOptions();
  }, []);
  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => { loadTasks(filters); }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleSort = (field: string) => {
    const newOrder = sortField === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortOrder(newOrder);
    setFilters(f => ({ ...f, sort_by: field, order: newOrder }));
  };
  const handlePageChange = (page: number) => {
    setFilters(f => ({ ...f, page }));
  };
  const handlePageSizeChange = (size: number) => {
    setFilters(f => ({ ...f, page_size: size, page: 1 }));
  };
  const handleStatusToggle = async (task: Task) => {
    setUpdating(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(ts => ts.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      console.error('Failed to update task', e);
    } finally {
      setUpdating(null);
    }
  };
  const getTaskTypeClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const toggleClientFilter = (id: string) => {
    setClientAll(false);
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleProjectFilter = (id: string) => {
    setProjectAll(false);
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleTaskTypeFilter = (type: string) => {
    setTaskAll(false);
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };
  const handleClientAllChange = () => {
    setClientAll(true);
    setSelectedClients(new Set());
  };
  const handleProjectAllChange = () => {
    setProjectAll(true);
    setSelectedProjects(new Set());
  };
  const handleTaskAllChange = () => {
    setTaskAll(true);
    setSelectedTaskTypes(new Set());
  };
  const clearAllFilters = () => {
    setClientAll(true);
    setProjectAll(true);
    setTaskAll(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAll && selectedClients.size > 0) count += selectedClients.size;
    if (!projectAll && selectedProjects.size > 0) count += selectedProjects.size;
    if (!taskAll && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };
  const applyFilters = () => {
    const newFilters: TaskListParams = { ...filters, page: 1 };
    if (!clientAll && selectedClients.size > 0) {
      newFilters.client_id = Array.from(selectedClients);
    } else {
      delete newFilters.client_id;
    }
    if (!projectAll && selectedProjects.size > 0) {
      newFilters.project_id = Array.from(selectedProjects);
    } else {
      delete newFilters.project_id;
    }
    if (!taskAll && selectedTaskTypes.size > 0) {
      newFilters.task_type = Array.from(selectedTaskTypes);
    } else {
      delete newFilters.task_type;
    }
    setFilters(newFilters);
    setFilterOpen(false);
  };
  const startIdx = (pagination.page - 1) * pagination.page_size + 1;
  const endIdx = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const activeFilterCount = getActiveFilterCount();
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-row">
        <div className="search-input-wrap">
          <img src={`${import.meta.env.BASE_URL}/icons/svg-106.svg`} alt="search" className="search-input-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${filterOpen ? 'filter-btn-active' : ''}`} onClick={() => setFilterOpen(!filterOpen)}>
          <img src={`${import.meta.env.BASE_URL}/icons/material.svg`} alt="filter" style={{width:'18px',height:'18px'}} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active" onClick={() => navigate('/worklist')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
            <img src={`${import.meta.env.BASE_URL}/icons/svg-108.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => loadTasks(filters)}>Retry</button>
        </div>
      ) : (
        <div className="worklist-table-wrapper">
          <div className="worklist-table">
            <div className="worklist-table-header">
              <div className="worklist-col worklist-col-client" onClick={() => handleSort('client_name')} style={{cursor:'pointer'}}>
                <span className="worklist-col-text">Client</span>
                <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-col-sort" />
              </div>
              <div className="worklist-col worklist-col-project" onClick={() => handleSort('project_name')} style={{cursor:'pointer'}}>
                <span className="worklist-col-text">Project</span>
                <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-col-sort" />
              </div>
              <div className="worklist-col worklist-col-step" onClick={() => handleSort('step_name')} style={{cursor:'pointer'}}>
                <span className="worklist-col-text">Step</span>
                <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-col-sort" />
              </div>
              <div className="worklist-col worklist-col-task" onClick={() => handleSort('task_type')} style={{cursor:'pointer'}}>
                <span className="worklist-col-text">Task</span>
                <img src={`${import.meta.env.BASE_URL}/icons/svg-109.svg`} alt="sort" className="worklist-col-sort" />
              </div>
              <div className="worklist-col worklist-col-status">
                <span className="worklist-col-text">Status</span>
              </div>
              <div className="worklist-col worklist-col-actions" />
            </div>
            {loading ? (
              <div style={{padding: '16px'}}>
                {[1,2,3,4,5,6,7,8,9,10].map(i => (
                  <div key={i} className="loading-skeleton" style={{height: '53px', marginBottom: '1px'}} />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="worklist-row">
                  <div className="worklist-cell worklist-cell-client">{task.client_name}</div>
                  <div className="worklist-cell worklist-cell-project">{task.project_name}</div>
                  <div className="worklist-cell worklist-cell-step">{task.step_name}</div>
                  <div className="worklist-cell worklist-cell-task">
                    <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                    <span className="task-type-text">{task.task_type}</span>
                  </div>
                  <div className="worklist-cell worklist-cell-status">
                    {task.status === 'completed' ? (
                      <button
                        className="status-btn completed"
                        onClick={() => handleStatusToggle(task)}
                        disabled={updating === task.id}
                      >
                        Completed
                        <img src={`${import.meta.env.BASE_URL}/icons/svg-114.svg`} alt="check" className="status-btn-icon" />
                      </button>
                    ) : (
                      <button
                        className="status-btn pending"
                        onClick={() => handleStatusToggle(task)}
                        disabled={updating === task.id}
                      >
                        Mark as Completed
                      </button>
                    )}
                  </div>
                  <div className="worklist-cell worklist-cell-actions" />
                </div>
              ))
            )}
          </div>
          {filterOpen && filterOptions && (
            <div className="filter-panel">
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-content">
                <div className="filter-section">
                  <span className="filter-section-label">CLIENT</span>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={clientAll} onChange={handleClientAllChange} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions.clients.map(c => (
                    <label key={c.id} className="filter-checkbox-item">
                      <input type="checkbox" checked={selectedClients.has(c.id)} onChange={() => toggleClientFilter(c.id)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-text">{c.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-section">
                  <span className="filter-section-label">PROJECT</span>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={projectAll} onChange={handleProjectAllChange} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions.projects.map(p => (
                    <label key={p.id} className="filter-checkbox-item">
                      <input type="checkbox" checked={selectedProjects.has(p.id)} onChange={() => toggleProjectFilter(p.id)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-text">{p.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-section">
                  <span className="filter-section-label">TASK</span>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={taskAll} onChange={handleTaskAllChange} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">All</span>
                  </label>
                  {filterOptions.task_types.map(t => (
                    <label key={t} className="filter-checkbox-item">
                      <input type="checkbox" checked={selectedTaskTypes.has(t)} onChange={() => toggleTaskTypeFilter(t)} />
                      <span className="filter-checkbox-custom" />
                      <span className="filter-checkbox-text">{t}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={applyFilters}>Apply({activeFilterCount})</button>
              </div>
            </div>
          )}
        </div>
      )}
      <div className="pagination-row">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startIdx}–{endIdx} of {pagination.total_items} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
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
            disabled={pagination.page <= 1}
            onClick={() => handlePageChange(pagination.page - 1)}
          >
            <img src={`${import.meta.env.BASE_URL}/icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).slice(0, 5).map(p => (
            <button
              key={p}
              className={`pagination-btn ${pagination.page === p ? 'active' : ''}`}
              onClick={() => handlePageChange(p)}
            >
              <span className="pagination-btn-text">{p}</span>
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={pagination.page >= pagination.total_pages}
            onClick={() => handlePageChange(pagination.page + 1)}
          >
            <img src={`${import.meta.env.BASE_URL}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}