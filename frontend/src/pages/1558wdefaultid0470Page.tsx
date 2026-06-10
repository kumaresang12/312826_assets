import { useState, useEffect, useCallback } from 'react';
import { get_tasks, update_task_status, get_task_filter_options } from '../api-client';
import type { Task, TaskListParams, TaskListResponse, TaskFilterOptions } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [view, setView] = useState<'flat' | 'grouped'>('flat');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [clientAll, setClientAll] = useState(true);
  const [projectAll, setProjectAll] = useState(true);
  const [taskAll, setTaskAll] = useState(true);
  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_task_filter_options();
      setFilterOptions(opts);
    } catch (e) { console.error(e); }
  }, []);
  useEffect(() => { loadFilterOptions(); }, [loadFilterOptions]);
  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: TaskListParams = { 
        search: search || undefined, 
        sort_by: sortBy, 
        order, 
        page, 
        page_size: pageSize, 
        view,
        client_name: clientAll ? undefined : Array.from(selectedClients),
        project_name: projectAll ? undefined : Array.from(selectedProjects),
        task_type: taskAll ? undefined : Array.from(selectedTaskTypes),
      };
      const res: TaskListResponse = await get_tasks(params);
      setTasks(res.items);
      setTotalItems(res.total_items);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [search, sortBy, order, page, pageSize, view, clientAll, selectedClients, projectAll, selectedProjects, taskAll, selectedTaskTypes]);
  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => { loadTasks(); }, 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);
  const handleStatusToggle = async (task: Task) => {
    setUpdatingId(task.id);
    try {
      const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) { console.error(e); }
    finally { setUpdatingId(null); }
  };
  const getTaskTypeClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const handleSort = (col: string) => {
    if (sortBy === col) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setOrder('asc');
    }
    setPage(1);
  };
  const toggleClientFilter = (name: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
    setClientAll(false);
  };
  const toggleProjectFilter = (name: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
    setProjectAll(false);
  };
  const toggleTaskTypeFilter = (type: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
    setTaskAll(false);
  };
  const handleClientAll = () => {
    setClientAll(true);
    setSelectedClients(new Set());
  };
  const handleProjectAll = () => {
    setProjectAll(true);
    setSelectedProjects(new Set());
  };
  const handleTaskAll = () => {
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
  const applyFilters = () => {
    setPage(1);
    setShowFilterPanel(false);
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!clientAll) count += selectedClients.size;
    if (!projectAll) count += selectedProjects.size;
    if (!taskAll) count += selectedTaskTypes.size;
    return count;
  };
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input">
          <img src="/icons/svg-106.svg" alt="search" className="search-input-icon" />
          <input type="text" placeholder="Search clients, projects or steps..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <button className="filter-btn filter-btn-active" onClick={() => setShowFilterPanel(!showFilterPanel)} style={{ borderColor: showFilterPanel ? 'var(--color-secondary)' : undefined }}>
          <img src="/icons/material.svg" alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${view === 'flat' ? 'active' : ''}`} onClick={() => setView('flat')}>
            <img src="/icons/svg-107.svg" alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${view === 'grouped' ? 'active' : ''}`} onClick={() => setView('grouped')}>
            <img src="/icons/svg-108.svg" alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="worklist-content-wrapper">
        <div className="worklist-table-area">
          {loading && !tasks.length ? (
            <div className="task-table">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="task-row">
                  <div className="loading-skeleton" style={{ width: '100%', height: 20 }} />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="error-state">
              <p className="error-state-text">Unable to load tasks. Please try again.</p>
              <button className="retry-btn" onClick={loadTasks}>Retry</button>
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-text">{search ? 'No matching tasks found' : 'No tasks pending'}</p>
            </div>
          ) : (
            <div className="task-table">
              <div className="task-table-header">
                <div className="task-table-col col-client" onClick={() => handleSort('client_name')}>
                  <span className="task-table-col-text">Client</span>
                  <img src="/icons/svg-109.svg" alt="sort" className="task-table-col-icon" />
                </div>
                <div className="task-table-col col-project" onClick={() => handleSort('project_name')}>
                  <span className="task-table-col-text">Project</span>
                  <img src="/icons/svg-109.svg" alt="sort" className="task-table-col-icon" />
                </div>
                <div className="task-table-col col-step" onClick={() => handleSort('step_name')}>
                  <span className="task-table-col-text">Step</span>
                  <img src="/icons/svg-109.svg" alt="sort" className="task-table-col-icon" />
                </div>
                <div className="task-table-col col-task" onClick={() => handleSort('task_type')}>
                  <span className="task-table-col-text">Task</span>
                  <img src="/icons/svg-109.svg" alt="sort" className="task-table-col-icon" />
                </div>
                <div className="task-table-col col-status">
                  <span className="task-table-col-text">Status</span>
                </div>
              </div>
              {tasks.map(task => (
                <div key={task.id} className="task-row">
                  <div className="task-cell task-cell-client">
                    <span className="task-client-name">{task.client_name}</span>
                  </div>
                  <div className="task-cell task-cell-project">
                    <span className="task-text">{task.project_name}</span>
                  </div>
                  <div className="task-cell task-cell-step">
                    <span className="task-text">{task.step_name}</span>
                  </div>
                  <div className="task-cell task-cell-task">
                    <div className="task-type">
                      <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                      <span className="task-type-text">{task.task_type}</span>
                    </div>
                  </div>
                  <div className="task-cell task-cell-status">
                    <button 
                      className={`status-btn ${task.status === 'Completed' ? 'completed' : 'pending'}`} 
                      onClick={() => handleStatusToggle(task)} 
                      disabled={updatingId === task.id}
                    >
                      {task.status === 'Completed' ? (
                        <>
                          <span>Completed</span>
                          <img src="/icons/svg-114.svg" alt="check" className="status-btn-icon" />
                        </>
                      ) : (updatingId === task.id ? 'Updating...' : 'Mark as Completed')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="pagination-per-page">
                <span className="pagination-text">Results per page</span>
                <select className="pagination-select" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
                <img src="/icons/svg-125.svg" alt="prev" />
              </button>
              {[...Array(Math.min(totalPages, 2))].map((_, i) => (
                <button key={i + 1} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>
                  <span className="pagination-num">{i + 1}</span>
                </button>
              ))}
              <button className="pagination-btn" disabled={page === totalPages || totalPages === 0} onClick={() => setPage(page + 1)}>
                <img src="/icons/svg-126.svg" alt="next" />
              </button>
            </div>
          </div>
        </div>
        {showFilterPanel && filterOptions && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-body">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <label className="filter-checkbox">
                  <input type="checkbox" checked={clientAll} onChange={handleClientAll} />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-text">All</span>
                </label>
                {filterOptions.clients.map(c => (
                  <label key={c.id} className="filter-checkbox">
                    <input type="checkbox" checked={selectedClients.has(c.name)} onChange={() => toggleClientFilter(c.name)} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">{c.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <label className="filter-checkbox">
                  <input type="checkbox" checked={projectAll} onChange={handleProjectAll} />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-text">All</span>
                </label>
                {filterOptions.projects.map(p => (
                  <label key={p.id} className="filter-checkbox">
                    <input type="checkbox" checked={selectedProjects.has(p.name)} onChange={() => toggleProjectFilter(p.name)} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">{p.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <label className="filter-checkbox">
                  <input type="checkbox" checked={taskAll} onChange={handleTaskAll} />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-text">All</span>
                </label>
                {filterOptions.task_types.map(t => (
                  <label key={t} className="filter-checkbox">
                    <input type="checkbox" checked={selectedTaskTypes.has(t)} onChange={() => toggleTaskTypeFilter(t)} />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-text">{t}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters}>Apply({getActiveFilterCount()})</button>
            </div>
          </div>
        )}
      </div>
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}