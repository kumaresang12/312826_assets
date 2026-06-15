import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist_tasks, get_worklist_filters, update_task_status } from '../api-client';
import type { WorklistTaskResponse, WorklistFiltersResponse, WorklistTaskListParams } from '../types';

type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
type SortOrder = 'asc' | 'desc';

const WorklistPage: React.FC = () => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<WorklistTaskResponse[]>([]);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('assigned_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTaskTypesSelected, setAllTaskTypesSelected] = useState(true);

  const loadTasks = useCallback(async (params: WorklistTaskListParams) => {
    try {
      setLoading(true);
      setError(null);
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

  const loadFilters = useCallback(async () => {
    try {
      const response = await get_worklist_filters();
      setFilters(response);
    } catch (e) {
      console.error('Failed to load filters:', e);
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    const params: WorklistTaskListParams = {
      search: search || undefined,
      sort_by: sortBy,
      order: sortOrder,
      page,
      page_size: pageSize
    };
    loadTasks(params);
  }, [sortBy, sortOrder, page, pageSize, loadTasks]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      const params: WorklistTaskListParams = {
        search: search || undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: 1,
        page_size: pageSize
      };
      setPage(1);
      loadTasks(params);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const interval = setInterval(() => {
      const params: WorklistTaskListParams = {
        search: search || undefined,
        sort_by: sortBy,
        order: sortOrder,
        page,
        page_size: pageSize
      };
      get_worklist_tasks(params).then(response => {
        setTasks(response.items);
        setTotalItems(response.pagination.total_items);
        setTotalPages(response.pagination.total_pages);
      }).catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, [search, sortBy, sortOrder, page, pageSize]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: WorklistTaskResponse) => {
    setUpdatingTask(task.id);
    try {
      const updated = await update_task_status(task.id, { is_completed: !task.is_completed });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(updated.is_completed ? 'Task marked as completed' : 'Task marked as pending');
    } catch (e) {
      setToast((e as Error).message);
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

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setPage(1);
  };

  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const toggleClientFilter = (clientId: string) => {
    setAllClientsSelected(false);
    setSelectedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  const toggleProjectFilter = (projectId: string) => {
    setAllProjectsSelected(false);
    setSelectedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const toggleTaskTypeFilter = (taskType: string) => {
    setAllTaskTypesSelected(false);
    setSelectedTaskTypes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskType)) {
        newSet.delete(taskType);
      } else {
        newSet.add(taskType);
      }
      return newSet;
    });
  };

  const toggleAllClients = () => {
    setAllClientsSelected(!allClientsSelected);
    if (!allClientsSelected) {
      setSelectedClients(new Set());
    }
  };

  const toggleAllProjects = () => {
    setAllProjectsSelected(!allProjectsSelected);
    if (!allProjectsSelected) {
      setSelectedProjects(new Set());
    }
  };

  const toggleAllTaskTypes = () => {
    setAllTaskTypesSelected(!allTaskTypesSelected);
    if (!allTaskTypesSelected) {
      setSelectedTaskTypes(new Set());
    }
  };

  const clearAllFilters = () => {
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTaskTypesSelected(true);
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };

  const applyFilters = () => {
    const params: WorklistTaskListParams = {
      search: search || undefined,
      sort_by: sortBy,
      order: sortOrder,
      page: 1,
      page_size: pageSize
    };
    if (!allClientsSelected && selectedClients.size > 0) {
      params.client_id = Array.from(selectedClients)[0];
    }
    if (!allProjectsSelected && selectedProjects.size > 0) {
      params.project_id = Array.from(selectedProjects)[0];
    }
    if (!allTaskTypesSelected && selectedTaskTypes.size > 0) {
      params.task_type = Array.from(selectedTaskTypes)[0];
    }
    setPage(1);
    loadTasks(params);
    setIsFilterOpen(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.size > 0) count += selectedClients.size;
    if (!allProjectsSelected && selectedProjects.size > 0) count += selectedProjects.size;
    if (!allTaskTypesSelected && selectedTaskTypes.size > 0) count += selectedTaskTypes.size;
    return count;
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (error) {
    return (
      <div className="page-container">
        <div className="page-content">
          <div className="error-state">
            <p className="error-state-text">Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={() => loadTasks({ sort_by: sortBy, order: sortOrder, page, page_size: pageSize })}>Retry</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-content">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-bar">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-106.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={() => setIsFilterOpen(true)}>
            <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn active" onClick={() => navigate('/worklist')}>
              <img src={`${BASE}/icons/svg-107.svg`} alt="List" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn" onClick={() => navigate('/worklist/grouped')}>
              <img src={`${BASE}/icons/svg-108.svg`} alt="Grouped" />
            </button>
          </div>
        </div>
        <div className="worklist-table-container">
          <table className="worklist-table">
            <thead className="worklist-table-header">
              <tr>
                <th>
                  <div className="column-header" onClick={() => handleSort('client_name')}>
                    <span>Client</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="column-header" onClick={() => handleSort('project_name')}>
                    <span>Project</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="column-header" onClick={() => handleSort('step_name')}>
                    <span>Step</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>
                  <div className="column-header" onClick={() => handleSort('task_type')}>
                    <span>Task</span>
                    <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" />
                  </div>
                </th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="worklist-table-body">
              {loading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <tr key={i}>
                    <td colSpan={6}>
                      <div className="loading-skeleton" style={{ height: 20 }} />
                    </td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <p className="empty-state-text">No tasks pending</p>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id}>
                    <td><span className="client-name">{task.client_name}</span></td>
                    <td><span className="project-name">{task.project_name}</span></td>
                    <td><span className="step-name">{task.step_name}</span></td>
                    <td>
                      <div className="task-type">
                        <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                        <span className="task-type-text">{task.task_type}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        className={`status-btn ${task.is_completed ? 'completed' : 'pending'}`}
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTask === task.id}
                      >
                        {task.is_completed ? (
                          <>
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-114.svg`} alt="Check" />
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
        {!loading && tasks.length > 0 && (
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="pagination-per-page">
                <span className="pagination-text">Results per page</span>
                <select className="pagination-select" value={pageSize} onChange={handlePageSizeChange}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
                <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>
                  {p}
                </button>
              ))}
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
      {isFilterOpen && (
        <>
          <div className="filter-overlay" onClick={() => setIsFilterOpen(false)} />
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
              <button className="filter-panel-close" onClick={() => setIsFilterOpen(false)}>×</button>
            </div>
            <div className="filter-panel-content">
              <div className="filter-sections">
                <div className="filter-section">
                  <span className="filter-section-title">CLIENT</span>
                  <div className="filter-options">
                    <label className="filter-option" onClick={toggleAllClients}>
                      <div className={`filter-checkbox ${allClientsSelected ? 'checked' : ''}`}>
                        {allClientsSelected && <span className="filter-checkbox-icon">✓</span>}
                      </div>
                      <span className="filter-option-label">All</span>
                    </label>
                    {filters?.clients.map(client => (
                      <label key={client.id} className="filter-option" onClick={() => toggleClientFilter(client.id)}>
                        <div className={`filter-checkbox ${!allClientsSelected && selectedClients.has(client.id) ? 'checked' : ''}`}>
                          {!allClientsSelected && selectedClients.has(client.id) && <span className="filter-checkbox-icon">✓</span>}
                        </div>
                        <span className="filter-option-label">{client.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-section">
                  <span className="filter-section-title">PROJECT</span>
                  <div className="filter-options">
                    <label className="filter-option" onClick={toggleAllProjects}>
                      <div className={`filter-checkbox ${allProjectsSelected ? 'checked' : ''}`}>
                        {allProjectsSelected && <span className="filter-checkbox-icon">✓</span>}
                      </div>
                      <span className="filter-option-label">All</span>
                    </label>
                    {filters?.projects.map(project => (
                      <label key={project.id} className="filter-option" onClick={() => toggleProjectFilter(project.id)}>
                        <div className={`filter-checkbox ${!allProjectsSelected && selectedProjects.has(project.id) ? 'checked' : ''}`}>
                          {!allProjectsSelected && selectedProjects.has(project.id) && <span className="filter-checkbox-icon">✓</span>}
                        </div>
                        <span className="filter-option-label">{project.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-section">
                  <span className="filter-section-title">TASK</span>
                  <div className="filter-options">
                    <label className="filter-option" onClick={toggleAllTaskTypes}>
                      <div className={`filter-checkbox ${allTaskTypesSelected ? 'checked' : ''}`}>
                        {allTaskTypesSelected && <span className="filter-checkbox-icon">✓</span>}
                      </div>
                      <span className="filter-option-label">All</span>
                    </label>
                    {filters?.task_types.map(taskType => (
                      <label key={taskType} className="filter-option" onClick={() => toggleTaskTypeFilter(taskType)}>
                        <div className={`filter-checkbox ${!allTaskTypesSelected && selectedTaskTypes.has(taskType) ? 'checked' : ''}`}>
                          {!allTaskTypesSelected && selectedTaskTypes.has(taskType) && <span className="filter-checkbox-icon">✓</span>}
                        </div>
                        <span className="filter-option-label">{taskType}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={applyFilters}>
                Apply{getActiveFilterCount() > 0 && <span className="filter-apply-count">({getActiveFilterCount()})</span>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default WorklistPage;