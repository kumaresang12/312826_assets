import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filters, complete_task } from '../api-client';
import type { WorklistTask, WorklistTaskListParams, WorklistFiltersResponse, FilterOption } from '../types';
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WorklistTaskListParams>({ page: 1, page_size: 10, sort_by: 'client_name', order: 'asc' });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOptions, setFilterOptions] = useState<WorklistFiltersResponse | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<string[]>([]);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grouped'>('table');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    setLoading(true);
    try {
      const response = await get_worklist_tasks(params);
      setTasks(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilterOptions(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);
  useEffect(() => {
    loadTasks(filters);
    loadFilters();
  }, []);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const newFilters = { ...filters, search: searchTerm || undefined, page: 1 };
      setFilters(newFilters);
      loadTasks(newFilters);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const handleSort = (field: 'client_name' | 'project_name' | 'step_name' | 'task_name') => {
    const newOrder: 'asc' | 'desc' = filters.sort_by === field && filters.order === 'asc' ? 'desc' : 'asc';
    const newFilters: WorklistTaskListParams = { ...filters, sort_by: field, order: newOrder, page: 1 };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handlePageSizeChange = (pageSize: number) => {
    const newFilters = { ...filters, page_size: pageSize, page: 1 };
    setFilters(newFilters);
    loadTasks(newFilters);
  };
  const handleCompleteTask = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: 'Completed' } : t));
      setToast('Task marked as completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const handleOpenFilter = () => {
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedTaskTypes([...selectedTaskTypes]);
    setIsFilterOpen(true);
  };
  const handleApplyFilters = () => {
    setSelectedClients([...tempSelectedClients]);
    setSelectedProjects([...tempSelectedProjects]);
    setSelectedTaskTypes([...tempSelectedTaskTypes]);
    const newFilters: WorklistTaskListParams = {
      ...filters,
      client_id: tempSelectedClients.length > 0 ? tempSelectedClients : undefined,
      project_id: tempSelectedProjects.length > 0 ? tempSelectedProjects : undefined,
      task_type: tempSelectedTaskTypes.length > 0 ? tempSelectedTaskTypes : undefined,
      page: 1
    };
    setFilters(newFilters);
    loadTasks(newFilters);
    setIsFilterOpen(false);
  };
  const handleClearFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedTaskTypes([]);
  };
  const toggleTempClient = (id: string) => {
    setTempSelectedClients(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };
  const toggleTempProject = (id: string) => {
    setTempSelectedProjects(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  };
  const toggleTempTaskType = (type: string) => {
    setTempSelectedTaskTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };
  const selectAllClients = () => {
    if (filterOptions) {
      const allSelected = filterOptions.clients.every(c => tempSelectedClients.includes(c.id));
      if (allSelected) {
        setTempSelectedClients([]);
      } else {
        setTempSelectedClients(filterOptions.clients.map(c => c.id));
      }
    }
  };
  const selectAllProjects = () => {
    if (filterOptions) {
      const allSelected = filterOptions.projects.every(p => tempSelectedProjects.includes(p.id));
      if (allSelected) {
        setTempSelectedProjects([]);
      } else {
        setTempSelectedProjects(filterOptions.projects.map(p => p.id));
      }
    }
  };
  const selectAllTaskTypes = () => {
    if (filterOptions) {
      const allSelected = filterOptions.task_types.every(t => tempSelectedTaskTypes.includes(t));
      if (allSelected) {
        setTempSelectedTaskTypes([]);
      } else {
        setTempSelectedTaskTypes([...filterOptions.task_types]);
      }
    }
  };
  const handleViewToggle = (mode: 'table' | 'grouped') => {
    setViewMode(mode);
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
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
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const activeFilterCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedTaskTypes.length;
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'filter-btn-active' : ''}`} onClick={handleOpenFilter}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => handleViewToggle('table')}>
            <img src={`${BASE}/icons/svg-1.svg`} alt="table view" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewToggle('grouped')}>
            <img src={`${BASE}/icons/svg-2.svg`} alt="grouped view" />
          </button>
        </div>
      </div>
      <div style={{ position: 'relative' }}>
        {isFilterOpen && (
          <div className="filter-dropdown">
            <div className="filter-dropdown-header">
              <span className="filter-dropdown-title">Filters</span>
            </div>
            <div className="filter-dropdown-body">
              {filterOptions && (
                <div className="filter-columns">
                  <div className="filter-column">
                    <div className="filter-column-title">CLIENT</div>
                    <div className="filter-checkbox-list">
                      <label className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={filterOptions.clients.length > 0 && filterOptions.clients.every(c => tempSelectedClients.includes(c.id))}
                          onChange={selectAllClients}
                        />
                        <span>All</span>
                      </label>
                      {filterOptions.clients.map((client: FilterOption) => (
                        <label key={client.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedClients.includes(client.id)}
                            onChange={() => toggleTempClient(client.id)}
                          />
                          <span>{client.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">PROJECT</div>
                    <div className="filter-checkbox-list">
                      <label className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={filterOptions.projects.length > 0 && filterOptions.projects.every(p => tempSelectedProjects.includes(p.id))}
                          onChange={selectAllProjects}
                        />
                        <span>All</span>
                      </label>
                      {filterOptions.projects.map((project: FilterOption) => (
                        <label key={project.id} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedProjects.includes(project.id)}
                            onChange={() => toggleTempProject(project.id)}
                          />
                          <span>{project.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="filter-column">
                    <div className="filter-column-title">TASK</div>
                    <div className="filter-checkbox-list">
                      <label className="filter-checkbox-item">
                        <input
                          type="checkbox"
                          checked={filterOptions.task_types.length > 0 && filterOptions.task_types.every(t => tempSelectedTaskTypes.includes(t))}
                          onChange={selectAllTaskTypes}
                        />
                        <span>All</span>
                      </label>
                      {filterOptions.task_types.map((type: string) => (
                        <label key={type} className="filter-checkbox-item">
                          <input
                            type="checkbox"
                            checked={tempSelectedTaskTypes.includes(type)}
                            onChange={() => toggleTempTaskType(type)}
                          />
                          <span>{type}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="filter-dropdown-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            </div>
          </div>
        )}
        {isFilterOpen && <div className="filter-overlay" onClick={() => setIsFilterOpen(false)} />}
      </div>
      <div className="data-table-container">
        <table className="data-table">
          <thead className="data-table-header">
            <tr>
              <th className="col-client">
                <div className="sortable-header" onClick={() => handleSort('client_name')}>
                  <span>Client</span>
                  <img src={`${BASE}/icons/svg-3.svg`} alt="sort" />
                </div>
              </th>
              <th className="col-project">
                <div className="sortable-header" onClick={() => handleSort('project_name')}>
                  <span>Project</span>
                  <img src={`${BASE}/icons/svg-3.svg`} alt="sort" />
                </div>
              </th>
              <th className="col-step">
                <div className="sortable-header" onClick={() => handleSort('step_name')}>
                  <span>Step</span>
                  <img src={`${BASE}/icons/svg-3.svg`} alt="sort" />
                </div>
              </th>
              <th className="col-task">
                <div className="sortable-header" onClick={() => handleSort('task_name')}>
                  <span>Task</span>
                  <img src={`${BASE}/icons/svg-3.svg`} alt="sort" />
                </div>
              </th>
              <th className="col-status">Status</th>
              <th className="col-actions"></th>
            </tr>
          </thead>
          <tbody className="data-table-body">
            {loading ? (
              [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                <tr key={i}>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '60%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '70%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '65%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 20, width: '50%' }} /></td>
                  <td><div className="loading-skeleton" style={{ height: 28, width: 100 }} /></td>
                  <td></td>
                </tr>
              ))
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--color-primary)' }}>No tasks found</td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr key={task.task_id}>
                  <td className="cell-client">{task.client_name}</td>
                  <td className="cell-project">{task.project_name}</td>
                  <td className="cell-step">{task.step_name}</td>
                  <td>
                    <div className="cell-task">
                      <span className={`task-indicator ${getTaskIndicatorClass(task.task_type)}`} />
                      <span className="task-name">{task.task_type}</span>
                    </div>
                  </td>
                  <td className="cell-status">
                    {task.status === 'Completed' ? (
                      <span className="status-btn completed">
                        Completed
                        <img src={`${BASE}/icons/svg-8.svg`} alt="check" />
                      </span>
                    ) : (
                      <button
                        className="status-btn mark-completed"
                        onClick={() => handleCompleteTask(task.task_id)}
                        disabled={completingTask === task.task_id}
                      >
                        {completingTask === task.task_id ? 'Completing...' : 'Mark as Completed'}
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
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pagination.page_size}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            <img src={`${BASE}/icons/svg-19.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              className={`pagination-btn page ${pagination.page === page ? 'active' : ''}`}
              onClick={() => handlePageChange(page)}
            >
              {page}
            </button>
          ))}
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            <img src={`${BASE}/icons/svg-20.svg`} alt="next" />
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}