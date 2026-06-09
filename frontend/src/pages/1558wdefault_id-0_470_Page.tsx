import { useState, useEffect, useCallback } from 'react';
import { get_tasks, get_tasks_grouped, get_task_filter_options, update_task_status } from '../api-client';
import type { TaskResponse, TaskFilterOptions, TaskListParams, TaskStatus, GroupedTasksResponse, GroupedClient, GroupedProject } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [allClientsSelected, setAllClientsSelected] = useState(true);
  const [allProjectsSelected, setAllProjectsSelected] = useState(true);
  const [allTaskTypesSelected, setAllTaskTypesSelected] = useState(true);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const loadTasks = useCallback(async (params: TaskListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      if (viewMode === 'grouped') {
        const res = await get_tasks_grouped({
          search: params.search || search || undefined,
          client_id: !allClientsSelected && selectedClients.length > 0 ? selectedClients : undefined,
          project_id: !allProjectsSelected && selectedProjects.length > 0 ? selectedProjects : undefined,
          task_type: !allTaskTypesSelected && selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
        });
        setGroupedData(res);
        const allClientIds = new Set(res.clients.map(c => c.client_id));
        const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
        setExpandedClients(allClientIds);
        setExpandedProjects(allProjectIds);
      } else {
        const res = await get_tasks({
          search: params.search || search || undefined,
          client_id: !allClientsSelected && selectedClients.length > 0 ? selectedClients : undefined,
          project_id: !allProjectsSelected && selectedProjects.length > 0 ? selectedProjects : undefined,
          task_type: !allTaskTypesSelected && selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
          sort_by: sortBy,
          order: sortOrder,
          page: params.page ?? pagination.page,
          page_size: params.page_size ?? pagination.page_size,
          view: viewMode
        });
        setTasks(res.items);
        setPagination(res.pagination);
      }
    } catch (e) {
      setError((e as Error).message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [search, selectedClients, selectedProjects, selectedTaskTypes, allClientsSelected, allProjectsSelected, allTaskTypesSelected, sortBy, sortOrder, pagination.page, pagination.page_size, viewMode]);
  useEffect(() => {
    loadTasks();
    const interval = setInterval(() => loadTasks(), 60000);
    return () => clearInterval(interval);
  }, [loadTasks]);
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const opts = await get_task_filter_options();
        setFilterOptions(opts);
      } catch (e) { console.error('Failed to load filter options', e); }
    };
    loadFilterOptions();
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
    setSortBy(key);
    setSortOrder(newOrder);
  };
  useEffect(() => {
    if (!loading && viewMode === 'flat') loadTasks({ page: 1 });
  }, [sortBy, sortOrder]);
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    loadTasks({ page: newPage });
  };
  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    loadTasks({ page_size: newSize, page: 1 });
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    const newStatus: TaskStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'grouped') {
        loadTasks();
      } else {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      }
      setToast(newStatus === 'completed' ? 'Task marked as completed' : 'Task marked as pending');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message || 'Failed to update task');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setUpdatingTaskId(null);
    }
  };
  const getActiveFilterCount = () => {
    let count = 0;
    if (!allClientsSelected && selectedClients.length > 0) count++;
    if (!allProjectsSelected && selectedProjects.length > 0) count++;
    if (!allTaskTypesSelected && selectedTaskTypes.length > 0) count++;
    return count;
  };
  const handleApplyFilters = () => {
    setShowFilters(false);
    loadTasks({ page: 1 });
  };
  const handleClearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllTaskTypesSelected(true);
  };
  const toggleAllClients = () => {
    if (allClientsSelected) {
      setAllClientsSelected(false);
    } else {
      setAllClientsSelected(true);
      setSelectedClients([]);
    }
  };
  const toggleAllProjects = () => {
    if (allProjectsSelected) {
      setAllProjectsSelected(false);
    } else {
      setAllProjectsSelected(true);
      setSelectedProjects([]);
    }
  };
  const toggleAllTaskTypes = () => {
    if (allTaskTypesSelected) {
      setAllTaskTypesSelected(false);
    } else {
      setAllTaskTypesSelected(true);
      setSelectedTaskTypes([]);
    }
  };
  const toggleClientFilter = (clientId: string) => {
    setAllClientsSelected(false);
    setSelectedClients(prev => prev.includes(clientId) ? prev.filter(c => c !== clientId) : [...prev, clientId]);
  };
  const toggleProjectFilter = (projectId: string) => {
    setAllProjectsSelected(false);
    setSelectedProjects(prev => prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]);
  };
  const toggleTaskTypeFilter = (taskType: string) => {
    setAllTaskTypesSelected(false);
    setSelectedTaskTypes(prev => prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]);
  };
  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };
  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };
  const getTaskTypeClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client', sortable: true, width: '20%', render: (v) => <span className="client-name">{String(v)}</span> },
    { key: 'project_name', header: 'Project', sortable: true, width: '20%', render: (v) => <span className="project-name">{String(v)}</span> },
    { key: 'step_name', header: 'Step', sortable: true, width: '18%', render: (v) => <span className="step-name">{String(v)}</span> },
    { key: 'task_type', header: 'Task', sortable: true, width: '15%', render: (v) => (
      <div className="task-type">
        <span className={`task-type-dot ${getTaskTypeClass(String(v))}`} />
        <span className="task-type-label">{String(v)}</span>
      </div>
    )},
    { key: 'status', header: 'Status', width: '15%', render: (_, row) => (
      <button className={`status-btn ${row.status}`} onClick={() => handleStatusToggle(row)} disabled={updatingTaskId === row.id}>
        {row.status === 'completed' ? (<><span>Completed</span><img src="/icons/svg-114.svg" alt="" style={{ width: 13, height: 13 }} /></>) : (updatingTaskId === row.id ? 'Updating...' : 'Mark as Completed')}
      </button>
    )}
  ];
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const renderTaskRow = (task: TaskResponse) => (
    <div key={task.id} className="grouped-task-row">
      <div className="grouped-task-step">{task.step_name}</div>
      <div className="grouped-task-type">
        <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
        <span>{task.task_type}</span>
      </div>
      <div className="grouped-task-status">
        <button className={`status-btn ${task.status}`} onClick={() => handleStatusToggle(task)} disabled={updatingTaskId === task.id}>
          {task.status === 'completed' ? (<><span>Completed</span><img src="/icons/svg-114.svg" alt="" style={{ width: 13, height: 13 }} /></>) : (updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed')}
        </button>
      </div>
    </div>
  );
  const renderProject = (project: GroupedProject) => {
    const isExpanded = expandedProjects.has(project.project_id);
    return (
      <div key={project.project_id} className="grouped-project">
        <div className="grouped-project-header" onClick={() => toggleProjectExpand(project.project_id)}>
          <img src="/icons/svg-52.svg" alt="" style={{ width: 14, height: 14, transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 150ms ease' }} />
          <span className="grouped-project-name">{project.project_name}</span>
          <span className="grouped-project-count">{project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}</span>
        </div>
        {isExpanded && (
          <>
            <div className="grouped-tasks-header">
              <div className="grouped-header-step">STEP</div>
              <div className="grouped-header-task">TASK</div>
              <div className="grouped-header-status">STATUS</div>
            </div>
            {project.tasks.map(renderTaskRow)}
          </>
        )}
      </div>
    );
  };
  const renderClient = (client: GroupedClient) => {
    const isExpanded = expandedClients.has(client.client_id);
    return (
      <div key={client.client_id} className="grouped-client">
        <div className="grouped-client-header" onClick={() => toggleClientExpand(client.client_id)}>
          <img src="/icons/svg-51.svg" alt="" style={{ width: 16, height: 16, transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 150ms ease' }} />
          <span className="grouped-client-name">{client.client_name}</span>
          <span className="grouped-client-count">{client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}</span>
        </div>
        {isExpanded && client.projects.map(renderProject)}
      </div>
    );
  };
  const displayedClients = groupedData?.clients.slice(0, clientsPerPage) ?? [];
  const filterCount = getActiveFilterCount();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src="/icons/svg-106.svg" alt="" className="search-icon" style={{ width: 16, height: 16 }} />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <button className={`filter-btn ${showFilters ? 'filter-btn-active' : ''}`} onClick={() => setShowFilters(!showFilters)} title="Filters">
          <img src="/icons/material.svg" alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => setViewMode('flat')} title="List view">
            <img src="/icons/svg-107.svg" alt="" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => setViewMode('grouped')} title="Grouped view">
            <img src="/icons/svg-108.svg" alt="" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {showFilters && filterOptions && (
          <>
            <div className="filter-dropdown-overlay" onClick={() => setShowFilters(false)} />
            <div className="filter-dropdown">
              <div className="filter-dropdown-header">
                <span className="filter-dropdown-title">Filters</span>
              </div>
              <div className="filter-dropdown-content">
                <div className="filter-column">
                  <div className="filter-column-header">CLIENT</div>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={allClientsSelected} onChange={toggleAllClients} className="filter-checkbox" />
                    <span>All</span>
                  </label>
                  {filterOptions.clients.map(c => (
                    <label key={c.id} className="filter-checkbox-item">
                      <input type="checkbox" checked={!allClientsSelected && selectedClients.includes(c.id)} onChange={() => toggleClientFilter(c.id)} className="filter-checkbox" />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-header">PROJECT</div>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={allProjectsSelected} onChange={toggleAllProjects} className="filter-checkbox" />
                    <span>All</span>
                  </label>
                  {filterOptions.projects.map(p => (
                    <label key={p.id} className="filter-checkbox-item">
                      <input type="checkbox" checked={!allProjectsSelected && selectedProjects.includes(p.id)} onChange={() => toggleProjectFilter(p.id)} className="filter-checkbox" />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>
                <div className="filter-column">
                  <div className="filter-column-header">TASK</div>
                  <label className="filter-checkbox-item">
                    <input type="checkbox" checked={allTaskTypesSelected} onChange={toggleAllTaskTypes} className="filter-checkbox" />
                    <span>All</span>
                  </label>
                  {filterOptions.task_types.map(t => (
                    <label key={t} className="filter-checkbox-item">
                      <input type="checkbox" checked={!allTaskTypesSelected && selectedTaskTypes.includes(t)} onChange={() => toggleTaskTypeFilter(t)} className="filter-checkbox" />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-dropdown-actions">
                <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
                <button className="filter-apply-btn" onClick={handleApplyFilters}>Apply{filterCount > 0 ? `(${filterCount})` : ''}</button>
              </div>
            </div>
          </>
        )}
        {error ? (
          <div className="error-state">
            <p>Unable to load tasks. Please try again.</p>
            <button className="retry-btn" onClick={() => loadTasks()}>Retry</button>
          </div>
        ) : viewMode === 'grouped' ? (
          <div className="grouped-container">
            {loading ? (
              <div className="loading-skeleton">
                {[1,2,3].map(i => (
                  <div key={i} className="skeleton-client">
                    <div className="skeleton-bar" style={{ width: '30%', height: 21 }} />
                  </div>
                ))}
              </div>
            ) : groupedData && groupedData.clients.length > 0 ? (
              displayedClients.map(renderClient)
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <img src="/icons/svg-25.svg" alt="" style={{ width: 48, height: 48, opacity: 0.3 }} />
                </div>
                <p>{search ? 'No matching tasks found' : 'No tasks pending'}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="table-container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <DataTable<TaskResponse> data={tasks} columns={columns} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} loading={loading} emptyMessage={search ? 'No matching tasks found' : 'No tasks pending'} />
          </div>
        )}
      </div>
      <div className="pagination-container">
        {viewMode === 'grouped' ? (
          <div className="pagination-info">
            <span>{groupedData?.total_tasks ?? 0} tasks across {groupedData?.total_clients ?? 0} clients</span>
            <div className="page-size-select">
              <span>Clients per page</span>
              <select className="page-size-dropdown" value={clientsPerPage} onChange={(e) => setClientsPerPage(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        ) : (
          <>
            <div className="pagination-info">
              <span>Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <div className="page-size-select">
                <span>Results per page</span>
                <select className="page-size-dropdown" value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
                <img src="/icons/svg-125.svg" alt="Previous" style={{ width: 16, height: 16 }} />
              </button>
              {[...Array(pagination.total_pages)].map((_, i) => (
                <button key={i} className={`page-btn ${pagination.page === i + 1 ? 'active' : ''}`} onClick={() => handlePageChange(i + 1)}>
                  {i + 1}
                </button>
              )).slice(0, 3)}
              <button className="page-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
                <img src="/icons/svg-126.svg" alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </>
        )}
      </div>
      <footer className="footer">© 2026 Accenture. All rights reserved.</footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}