import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, update_task_status, get_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskStatus, FilterOptions, TaskType } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<TaskListParams>({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' });
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<TaskType>>(new Set());
  const [clientsAll, setClientsAll] = useState(true);
  const [projectsAll, setProjectsAll] = useState(true);
  const [taskTypesAll, setTaskTypesAll] = useState(true);
  const loadTasks = useCallback(async (p: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks(p);
      setTasks(res.items);
      setTotalItems(res.pagination.total_items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_filter_options();
      setFilterOptions(opts);
    } catch (e) { console.error(e); }
  }, []);
  useEffect(() => { loadTasks(params); }, [params, loadTasks]);
  useEffect(() => { loadFilterOptions(); }, [loadFilterOptions]);
  useEffect(() => {
    const interval = setInterval(() => { loadTasks(params); }, 60000);
    return () => clearInterval(interval);
  }, [params, loadTasks]);
  const handleSearch = (val: string) => {
    setSearch(val);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setParams(p => ({ ...p, search: val || undefined, page: 1 })); }, 300);
    setDebounce(t);
  };
  const handleSort = (field: TaskListParams['sort_by']) => {
    setParams(p => ({ ...p, sort_by: field, order: p.sort_by === field && p.order === 'asc' ? 'desc' : 'asc', page: 1 }));
  };
  const handleStatusToggle = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingId(task.id);
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
    } catch (e) { console.error(e); }
    finally { setUpdatingId(null); }
  };
  const handlePageChange = (page: number) => { setParams(p => ({ ...p, page })); };
  const handlePageSizeChange = (size: number) => { setParams(p => ({ ...p, page_size: size, page: 1 })); };
  const toggleClientFilter = (id: string) => {
    setClientsAll(false);
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleProjectFilter = (id: string) => {
    setProjectsAll(false);
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleTaskTypeFilter = (type: TaskType) => {
    setTaskTypesAll(false);
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };
  const toggleClientsAll = () => {
    setClientsAll(true);
    setSelectedClients(new Set());
  };
  const toggleProjectsAll = () => {
    setProjectsAll(true);
    setSelectedProjects(new Set());
  };
  const toggleTaskTypesAll = () => {
    setTaskTypesAll(true);
    setSelectedTaskTypes(new Set());
  };
  const handleClearFilters = () => {
    setClientsAll(true);
    setProjectsAll(true);
    setTaskTypesAll(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientsAll && selectedClients.size > 0) count += selectedClients.size;
    if (!projectsAll && selectedProjects.size > 0) count += selectedProjects.size;
    if (!taskTypesAll && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };
  const handleApplyFilters = () => {
    const newParams: TaskListParams = { ...params, page: 1 };
    if (!clientsAll && selectedClients.size > 0) {
      newParams.client_id = Array.from(selectedClients);
    } else {
      newParams.client_id = undefined;
    }
    if (!projectsAll && selectedProjects.size > 0) {
      newParams.project_id = Array.from(selectedProjects);
    } else {
      newParams.project_id = undefined;
    }
    if (!taskTypesAll && selectedTaskTypes.size > 0) {
      newParams.task_type = Array.from(selectedTaskTypes);
    } else {
      newParams.task_type = undefined;
    }
    setParams(newParams);
    setFilterOpen(false);
  };
  const startItem = ((params.page || 1) - 1) * (params.page_size || 10) + 1;
  const endItem = Math.min((params.page || 1) * (params.page_size || 10), totalItems);
  const getTaskTypeDotClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const activeFilterCount = getActiveFilterCount();
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => handleSearch(e.target.value)} />
        </div>
        <button className={`filter-btn ${filterOpen ? 'active' : ''}`} onClick={() => setFilterOpen(!filterOpen)}>
          <img src={`${BASE}/icons/material.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active"><img src={`${BASE}/icons/svg-107.svg`} alt="list" /></button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}><img src={`${BASE}/icons/svg-108.svg`} alt="grouped" /></button>
        </div>
      </div>
      {error && <div style={{ padding: 16, color: 'var(--color-error)' }}>{error} <button onClick={() => loadTasks(params)}>Retry</button></div>}
      {loading && tasks.length === 0 && <div style={{ padding: 16 }}>Loading...</div>}
      {!loading && tasks.length === 0 && !error && <div style={{ padding: 16, color: 'var(--color-primary)' }}>No tasks pending</div>}
      {tasks.length > 0 && (
        <div className="task-table">
          <div className="task-table-header">
            <div className="table-header-cell col-client" onClick={() => handleSort('client_name')} style={{ cursor: 'pointer' }}>
              <span>Client</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" />
            </div>
            <div className="table-header-cell col-project" onClick={() => handleSort('project_name')} style={{ cursor: 'pointer' }}>
              <span>Project</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" />
            </div>
            <div className="table-header-cell col-step" onClick={() => handleSort('step_name')} style={{ cursor: 'pointer' }}>
              <span>Step</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" />
            </div>
            <div className="table-header-cell col-task" onClick={() => handleSort('task_type')} style={{ cursor: 'pointer' }}>
              <span>Task</span>
              <img src={`${BASE}/icons/svg-109.svg`} alt="sort" />
            </div>
            <div className="table-header-cell col-status">
              <span>Status</span>
            </div>
          </div>
          {tasks.map(task => (
            <div key={task.id} className="task-row">
              <div className="task-cell client">{task.client_name}</div>
              <div className="task-cell project">{task.project_name}</div>
              <div className="task-cell step">{task.step_name}</div>
              <div className="task-cell task-type">
                <span className={`task-type-dot ${getTaskTypeDotClass(task.task_type)}`} />
                <span className="task-type-text">{task.task_type}</span>
              </div>
              <div className="task-cell status">
                <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingId === task.id}>
                  {task.status === 'completed' ? (
                    <>Completed<img src={`${BASE}/icons/svg-114.svg`} alt="check" /></>
                  ) : 'Mark as Completed'}
                </button>
              </div>
            </div>
          ))}
          {filterOpen && filterOptions && (
            <div className="filter-panel">
              <div className="filter-panel-header">
                <span className="filter-panel-title">Filters</span>
              </div>
              <div className="filter-panel-content">
                <div className="filter-column">
                  <div className="filter-column-title">CLIENT</div>
                  <div className="filter-option" onClick={toggleClientsAll}>
                    <div className={`filter-checkbox ${clientsAll ? 'checked' : ''}`}>
                      {clientsAll && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  {filterOptions.clients.map(c => (
                    <div key={c.id} className="filter-option" onClick={() => toggleClientFilter(c.id)}>
                      <div className={`filter-checkbox ${!clientsAll && selectedClients.has(c.id) ? 'checked' : ''}`}>
                        {!clientsAll && selectedClients.has(c.id) && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{c.name}</span>
                    </div>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">PROJECT</div>
                  <div className="filter-option" onClick={toggleProjectsAll}>
                    <div className={`filter-checkbox ${projectsAll ? 'checked' : ''}`}>
                      {projectsAll && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  {filterOptions.projects.map(p => (
                    <div key={p.id} className="filter-option" onClick={() => toggleProjectFilter(p.id)}>
                      <div className={`filter-checkbox ${!projectsAll && selectedProjects.has(p.id) ? 'checked' : ''}`}>
                        {!projectsAll && selectedProjects.has(p.id) && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{p.name}</span>
                    </div>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-title">TASK</div>
                  <div className="filter-option" onClick={toggleTaskTypesAll}>
                    <div className={`filter-checkbox ${taskTypesAll ? 'checked' : ''}`}>
                      {taskTypesAll && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                    </div>
                    <span className="filter-option-label">All</span>
                  </div>
                  {filterOptions.task_types.map(t => (
                    <div key={t} className="filter-option" onClick={() => toggleTaskTypeFilter(t)}>
                      <div className={`filter-checkbox ${!taskTypesAll && selectedTaskTypes.has(t) ? 'checked' : ''}`}>
                        {!taskTypesAll && selectedTaskTypes.has(t) && <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </div>
                      <span className="filter-option-label">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="filter-panel-footer">
                <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply({activeFilterCount})</button>
              </div>
            </div>
          )}
        </div>
      )}
      {tasks.length > 0 && (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
            <div className="results-per-page">
              <span className="pagination-text">Results per page</span>
              <select className="results-select" value={params.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={(params.page || 1) <= 1} onClick={() => handlePageChange((params.page || 1) - 1)}>
              <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
            </button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
              <button key={p} className={`pagination-btn ${p === params.page ? 'active' : ''}`} onClick={() => handlePageChange(p)}>
                <span className={`pagination-num ${p === params.page ? 'active' : ''}`}>{p}</span>
              </button>
            ))}
            <button className="pagination-btn" disabled={(params.page || 1) >= totalPages} onClick={() => handlePageChange((params.page || 1) + 1)}>
              <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}