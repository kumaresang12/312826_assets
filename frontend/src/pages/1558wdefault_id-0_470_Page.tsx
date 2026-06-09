import { useState, useEffect, useCallback, useRef } from 'react';
import { get_tasks, get_tasks_grouped, get_task_filter_options, update_task_status } from '../api-client';
import type { TaskResponse, TaskListParams, TaskFilterOptions, TaskStatus, TaskGroupedResponse, TaskGroupedParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<TaskGroupedResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10 });
  const [groupedFilters, setGroupedFilters] = useState<TaskGroupedParams>({ clients_per_page: 10 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTasks, setUpdatingTasks] = useState<Set<string>>(new Set());
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set());
  const filterRef = useRef<HTMLDivElement>(null);

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_tasks(params);
      setTasks(data.items);
      setPagination(data.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadGroupedTasks = useCallback(async (params: TaskGroupedParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_tasks_grouped(params);
      setGroupedData(data);
      const clientIds = new Set(data.clients.map(c => c.client_id));
      setExpandedClients(clientIds);
      const projectIds = new Set<string>();
      data.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
      setExpandedProjects(projectIds);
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
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'flat') {
      loadTasks(filters);
    } else {
      loadGroupedTasks(groupedFilters);
    }
    loadFilterOptions();
  }, [loadTasks, loadGroupedTasks, loadFilterOptions, filters, groupedFilters, viewMode]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (viewMode === 'flat') {
        loadTasks(filters);
      } else {
        loadGroupedTasks(groupedFilters);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, groupedFilters, viewMode, loadTasks, loadGroupedTasks]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    if (isFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFilterOpen]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      if (viewMode === 'flat') {
        setFilters(prev => ({ ...prev, search: value, page: 1 }));
      } else {
        setGroupedFilters(prev => ({ ...prev, search: value }));
      }
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: key,
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };

  const handleClientsPerPageChange = (count: number) => {
    setGroupedFilters(prev => ({ ...prev, clients_per_page: count }));
  };

  const handleToggleStatus = async (task: TaskResponse) => {
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    setUpdatingTasks(prev => new Set(prev).add(task.id));
    try {
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else {
        loadGroupedTasks(groupedFilters);
      }
      setToast(`Task marked as ${newStatus}`);
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTasks(prev => {
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
    }
  };

  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleFilterClient = (clientId: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleFilterProject = (projectId: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleFilterTaskType = (taskType: string) => {
    setSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (next.has(taskType)) next.delete(taskType);
      else next.add(taskType);
      return next;
    });
  };

  const handleClearFilters = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedTaskTypes(new Set());
  };

  const handleApplyFilters = () => {
    const clientIds = Array.from(selectedClients);
    const projectIds = Array.from(selectedProjects);
    const taskTypes = Array.from(selectedTaskTypes);
    if (viewMode === 'flat') {
      setFilters(prev => ({
        ...prev,
        client_id: clientIds.length > 0 ? clientIds : undefined,
        project_id: projectIds.length > 0 ? projectIds : undefined,
        task_type: taskTypes.length > 0 ? taskTypes : undefined,
        page: 1,
      }));
    } else {
      setGroupedFilters(prev => ({
        ...prev,
        client_id: clientIds.length > 0 ? clientIds : undefined,
        project_id: projectIds.length > 0 ? projectIds : undefined,
        task_type: taskTypes.length > 0 ? taskTypes : undefined,
      }));
    }
    setIsFilterOpen(false);
  };

  const activeFilterCount = selectedClients.size + selectedProjects.size + selectedTaskTypes.size;

  const formatTaskType = (type: string) => type.replace('_', ' ');
  const getTaskTypeDotClass = (type: string) => {
    if (type === 'Review') return 'task-dot-review';
    if (type === 'Approval') return 'task-dot-approval';
    return 'task-dot-input';
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client', sortable: true, width: '20%', render: (_, row) => <span className="cell-client">{row.client_name}</span> },
    { key: 'project_name', header: 'Project', sortable: true, width: '20%', render: (_, row) => <span className="cell-project">{row.project_name}</span> },
    { key: 'step_name', header: 'Step', sortable: true, width: '18%', render: (_, row) => <span className="cell-step">{row.step_name}</span> },
    { key: 'task_type', header: 'Task', sortable: true, width: '15%', render: (_, row) => (
      <div className="task-type-cell">
        <span className={`task-type-dot ${row.task_type.toLowerCase().replace('_', '')}`} />
        <span className="task-type-label">{formatTaskType(row.task_type)}</span>
      </div>
    )},
    { key: 'status', header: 'Status', width: '15%', render: (_, row) => (
      <button className={`status-btn ${row.status}`} onClick={() => handleToggleStatus(row)} disabled={updatingTasks.has(row.id)}>
        {row.status === 'completed' ? (
          <><span>Completed</span><img src="/icons/svg-114.svg" alt="" style={{ width: 13, height: 13 }} /></>
        ) : (
          <span>{updatingTasks.has(row.id) ? 'Updating…' : 'Mark as Completed'}</span>
        )}
      </button>
    )},
  ];

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  const renderGroupedView = () => {
    if (!groupedData) return null;
    return (
      <div className="grouped-container">
        {groupedData.clients.map((client) => (
          <div key={client.client_id} className="client-group">
            <div className="client-header" onClick={() => toggleClient(client.client_id)}>
              <img src="/icons/svg-29.svg" alt="" style={{ width: 14, height: 14, transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
              <span className="client-name">{client.client_name}</span>
              <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </div>
            {expandedClients.has(client.client_id) && client.projects.map((project) => (
              <div key={project.project_id} className="project-group">
                <div className="project-header" onClick={() => toggleProject(project.project_id)}>
                  <img src="/icons/svg-29.svg" alt="" style={{ width: 14, height: 14, transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
                  <span className="project-name">{project.project_name}</span>
                  <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                </div>
                {expandedProjects.has(project.project_id) && (
                  <>
                    <div className="task-table-header">
                      <div className="task-col-step">STEP</div>
                      <div className="task-col-type">TASK</div>
                      <div className="task-col-status">STATUS</div>
                      <div className="task-col-action"></div>
                    </div>
                    {project.tasks.map((task) => (
                      <div key={task.id} className="task-row">
                        <div className="task-col-step">{task.step_name}</div>
                        <div className="task-col-type">
                          <span className={`task-dot ${getTaskTypeDotClass(task.task_type)}`} />
                          <span>{formatTaskType(task.task_type)}</span>
                        </div>
                        <div className="task-col-status">
                          <button className={`grouped-status-btn ${task.status}`} onClick={() => handleToggleStatus(task)} disabled={updatingTasks.has(task.id)}>
                            {task.status === 'completed' ? 'Completed' : (updatingTasks.has(task.id) ? 'Updating…' : 'Mark as Completed')}
                          </button>
                        </div>
                        <div className="task-col-action"></div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-106.svg" alt="Search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-wrapper" ref={filterRef}>
          <button className={`filter-btn ${isFilterOpen ? 'active' : ''}`} onClick={() => setIsFilterOpen(!isFilterOpen)}>
            <img src="/icons/material.svg" alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          {isFilterOpen && (
            <div className="filter-popover">
              <div className="filter-header">Filters</div>
              <div className="filter-content">
                <div className="filter-section">
                  <div className="filter-section-title">CLIENT</div>
                  <label className="filter-checkbox">
                    <input type="checkbox" checked={selectedClients.size === 0} onChange={() => setSelectedClients(new Set())} />
                    <span className="checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.clients.map(client => (
                    <label key={client.id} className="filter-checkbox">
                      <input type="checkbox" checked={selectedClients.has(client.id)} onChange={() => toggleFilterClient(client.id)} />
                      <span className="checkbox-custom"></span>
                      <span>{client.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">PROJECT</div>
                  <label className="filter-checkbox">
                    <input type="checkbox" checked={selectedProjects.size === 0} onChange={() => setSelectedProjects(new Set())} />
                    <span className="checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.projects.map(project => (
                    <label key={project.id} className="filter-checkbox">
                      <input type="checkbox" checked={selectedProjects.has(project.id)} onChange={() => toggleFilterProject(project.id)} />
                      <span className="checkbox-custom"></span>
                      <span>{project.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-section">
                  <div className="filter-section-title">TASK</div>
                  <label className="filter-checkbox">
                    <input type="checkbox" checked={selectedTaskTypes.size === 0} onChange={() => setSelectedTaskTypes(new Set())} />
                    <span className="checkbox-custom"></span>
                    <span>All</span>
                  </label>
                  {filterOptions?.task_types.map(type => (
                    <label key={type} className="filter-checkbox">
                      <input type="checkbox" checked={selectedTaskTypes.has(type)} onChange={() => toggleFilterTaskType(type)} />
                      <span className="checkbox-custom"></span>
                      <span>{formatTaskType(type)}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-footer">
                <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply{activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</button>
              </div>
            </div>
          )}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')}>
            <img src="/icons/svg-107.svg" alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')}>
            <img src="/icons/svg-108.svg" alt="Grouped view" />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-message">
          <p>Unable to load tasks. Please try again.</p>
          <button onClick={() => viewMode === 'flat' ? loadTasks(filters) : loadGroupedTasks(groupedFilters)} style={{ marginTop: 8, padding: '8px 16px', cursor: 'pointer' }}>Retry</button>
        </div>
      ) : viewMode === 'flat' ? (
        <>
          <DataTable<TaskResponse> data={tasks} columns={columns} loading={loading} sortBy={filters.sort_by} sortOrder={filters.order as 'asc' | 'desc'} onSort={handleSort} emptyMessage="No tasks pending" />
          <div className="pagination">
            <div className="pagination-info">
              <span className="pagination-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <div className="page-size-select">
                <span className="pagination-text">Results per page</span>
                <div className="page-size-dropdown">
                  <span>{pagination.page_size}</span>
                  <img src="/icons/image.svg" alt="" style={{ width: 12, height: 12 }} />
                  <select value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
                <img src="/icons/svg-125.svg" alt="Previous" />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((p) => (
                <button key={p} className={`page-btn ${pagination.page === p ? 'active' : ''}`} onClick={() => handlePageChange(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
                <img src="/icons/svg-126.svg" alt="Next" />
              </button>
            </div>
          </div>
        </>
      ) : loading ? (
        <div className="grouped-container">
          {[1, 2, 3].map(i => (
            <div key={i} className="client-group">
              <div className="client-header"><div className="skeleton" style={{ width: 200, height: 21 }} /></div>
            </div>
          ))}
        </div>
      ) : groupedData && groupedData.clients.length === 0 ? (
        <div className="empty-state">No tasks pending</div>
      ) : (
        <>
          {renderGroupedView()}
          <div className="grouped-footer">
            <div className="grouped-footer-info">
              <span className="pagination-text">{groupedData?.total_tasks} tasks across {groupedData?.total_clients} clients</span>
              <div className="clients-per-page">
                <span className="pagination-text">Clients per page</span>
                <div className="clients-per-page-select">
                  <span>{groupedFilters.clients_per_page || 10}</span>
                  <img src="/icons/image.svg" alt="" style={{ width: 12, height: 12 }} />
                  <select value={groupedFilters.clients_per_page || 10} onChange={(e) => handleClientsPerPageChange(Number(e.target.value))}>
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}