import { useState, useEffect, useCallback, useRef } from 'react';
import { BASE, get_tasks, complete_task, get_clients, get_projects } from '../api-client';
import type { TaskResponse, TaskListParams, PaginationMeta, GroupedClient, ClientResponse, ProjectResponse } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
interface FilterState {
  selectedClients: string[];
  selectedProjects: string[];
  selectedTaskTypes: string[];
}
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [groupedData, setGroupedData] = useState<GroupedClient[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10, view: 'flat' });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [filterState, setFilterState] = useState<FilterState>({
    selectedClients: [],
    selectedProjects: [],
    selectedTaskTypes: []
  });
  const [pendingFilterState, setPendingFilterState] = useState<FilterState>({
    selectedClients: [],
    selectedProjects: [],
    selectedTaskTypes: []
  });
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const filterPanelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    get_clients({ page_size: 50 }).then(r => setClients(r.items)).catch(() => {});
    get_projects({ page_size: 50 }).then(r => setProjects(r.items)).catch(() => {});
  }, []);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showFilterPanel && filterPanelRef.current && !filterPanelRef.current.contains(e.target as Node) && filterBtnRef.current && !filterBtnRef.current.contains(e.target as Node)) {
        setShowFilterPanel(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilterPanel]);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setPagination(res.pagination);
      if (res.grouped) {
        setGroupedData(res.grouped.clients);
        const clientIds = new Set(res.grouped.clients.map(c => c.client_id));
        const projectIds = new Set<string>();
        res.grouped.clients.forEach(c => c.projects.forEach(p => projectIds.add(p.project_id)));
        setExpandedClients(clientIds);
        setExpandedProjects(projectIds);
      } else {
        setGroupedData([]);
      }
    } catch { }
    setLoading(false);
  }, []);
  useEffect(() => { loadTasks(filters); }, [filters, loadTasks]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleComplete = async (id: string) => {
    setCompleting(id);
    try {
      const updated = await complete_task(id);
      setTasks(ts => ts.map(t => t.id === id ? updated : t));
      if (filters.view === 'grouped') {
        setGroupedData(gd => gd.map(client => ({
          ...client,
          projects: client.projects.map(proj => ({
            ...proj,
            tasks: proj.tasks.map(t => t.id === id ? updated : t)
          }))
        })));
      }
    } catch { }
    setCompleting(null);
  };
  const handleSort = (col: string) => {
    setFilters(f => ({
      ...f,
      sort_by: col,
      order: f.sort_by === col && f.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handlePageChange = (page: number) => { setFilters(f => ({ ...f, page })); };
  const handlePageSizeChange = (size: number) => { setFilters(f => ({ ...f, page_size: size, page: 1 })); };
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
  const getTaskTypeClass = (type: string) => {
    if (type === 'Review') return 'review';
    if (type === 'Approval') return 'approval';
    return 'input-required';
  };
  const handleFilterToggle = () => {
    if (!showFilterPanel) {
      setPendingFilterState({ ...filterState });
    }
    setShowFilterPanel(!showFilterPanel);
  };
  const toggleFilterClient = (clientId: string) => {
    setPendingFilterState(prev => {
      if (clientId === 'all') {
        return { ...prev, selectedClients: [] };
      }
      const isSelected = prev.selectedClients.includes(clientId);
      return {
        ...prev,
        selectedClients: isSelected
          ? prev.selectedClients.filter(id => id !== clientId)
          : [...prev.selectedClients, clientId]
      };
    });
  };
  const toggleFilterProject = (projectId: string) => {
    setPendingFilterState(prev => {
      if (projectId === 'all') {
        return { ...prev, selectedProjects: [] };
      }
      const isSelected = prev.selectedProjects.includes(projectId);
      return {
        ...prev,
        selectedProjects: isSelected
          ? prev.selectedProjects.filter(id => id !== projectId)
          : [...prev.selectedProjects, projectId]
      };
    });
  };
  const toggleFilterTaskType = (taskType: string) => {
    setPendingFilterState(prev => {
      if (taskType === 'all') {
        return { ...prev, selectedTaskTypes: [] };
      }
      const isSelected = prev.selectedTaskTypes.includes(taskType);
      return {
        ...prev,
        selectedTaskTypes: isSelected
          ? prev.selectedTaskTypes.filter(t => t !== taskType)
          : [...prev.selectedTaskTypes, taskType]
      };
    });
  };
  const handleClearFilters = () => {
    setPendingFilterState({ selectedClients: [], selectedProjects: [], selectedTaskTypes: [] });
  };
  const handleApplyFilters = () => {
    setFilterState(pendingFilterState);
    const activeFilterCount = pendingFilterState.selectedClients.length + pendingFilterState.selectedProjects.length + pendingFilterState.selectedTaskTypes.length;
    setFilters(f => ({
      ...f,
      client_id: pendingFilterState.selectedClients.length > 0 ? pendingFilterState.selectedClients : undefined,
      project_id: pendingFilterState.selectedProjects.length > 0 ? pendingFilterState.selectedProjects : undefined,
      task_type: pendingFilterState.selectedTaskTypes.length > 0 ? pendingFilterState.selectedTaskTypes : undefined,
      page: 1
    }));
    setShowFilterPanel(false);
  };
  const activeFilterCount = filterState.selectedClients.length + filterState.selectedProjects.length + filterState.selectedTaskTypes.length;
  const totalTasks = filters.view === 'grouped' ? groupedData.reduce((sum, c) => sum + c.task_count, 0) : pagination.total_items;
  const totalClients = groupedData.length;
  const renderFilterPanel = () => (
    <div className="filter-panel" ref={filterPanelRef}>
      <div className="filter-panel-header">
        <span className="filter-panel-title">Filters</span>
      </div>
      <div className="filter-panel-body">
        <div className="filter-column">
          <div className="filter-column-title">CLIENT</div>
          <div className="filter-option" onClick={() => toggleFilterClient('all')}>
            <div className={`filter-checkbox ${pendingFilterState.selectedClients.length === 0 ? 'checked' : ''}`}>
              {pendingFilterState.selectedClients.length === 0 && (
                <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <span className="filter-option-label">All</span>
          </div>
          {clients.slice(0, 4).map(client => (
            <div key={client.id} className="filter-option" onClick={() => toggleFilterClient(client.id)}>
              <div className={`filter-checkbox ${pendingFilterState.selectedClients.includes(client.id) ? 'checked' : ''}`}>
                {pendingFilterState.selectedClients.includes(client.id) && (
                  <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">{client.name}</span>
            </div>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">PROJECT</div>
          <div className="filter-option" onClick={() => toggleFilterProject('all')}>
            <div className={`filter-checkbox ${pendingFilterState.selectedProjects.length === 0 ? 'checked' : ''}`}>
              {pendingFilterState.selectedProjects.length === 0 && (
                <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <span className="filter-option-label">All</span>
          </div>
          {projects.slice(0, 5).map(project => (
            <div key={project.id} className="filter-option" onClick={() => toggleFilterProject(project.id)}>
              <div className={`filter-checkbox ${pendingFilterState.selectedProjects.includes(project.id) ? 'checked' : ''}`}>
                {pendingFilterState.selectedProjects.includes(project.id) && (
                  <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">{project.name}</span>
            </div>
          ))}
        </div>
        <div className="filter-column">
          <div className="filter-column-title">TASK</div>
          <div className="filter-option" onClick={() => toggleFilterTaskType('all')}>
            <div className={`filter-checkbox ${pendingFilterState.selectedTaskTypes.length === 0 ? 'checked' : ''}`}>
              {pendingFilterState.selectedTaskTypes.length === 0 && (
                <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <span className="filter-option-label">All</span>
          </div>
          {TASK_TYPE_OPTIONS.map(taskType => (
            <div key={taskType} className="filter-option" onClick={() => toggleFilterTaskType(taskType)}>
              <div className={`filter-checkbox ${pendingFilterState.selectedTaskTypes.includes(taskType) ? 'checked' : ''}`}>
                {pendingFilterState.selectedTaskTypes.includes(taskType) && (
                  <svg className="filter-checkbox-icon" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5L4 7L8 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="filter-option-label">{taskType}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="filter-panel-footer">
        <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
        <button className="filter-apply-btn" onClick={handleApplyFilters}>
          Apply({pendingFilterState.selectedClients.length + pendingFilterState.selectedProjects.length + pendingFilterState.selectedTaskTypes.length})
        </button>
      </div>
    </div>
  );
  const renderFlatView = () => (
    <>
      <div className="task-table">
        <div className="task-table-header">
          <div className="task-table-col col-client" onClick={() => handleSort('client_name')} style={{ cursor: 'pointer' }}>
            <span className="task-table-col-text">Client</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-col-sort" />
          </div>
          <div className="task-table-col col-project" onClick={() => handleSort('project_name')} style={{ cursor: 'pointer' }}>
            <span className="task-table-col-text">Project</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-col-sort" />
          </div>
          <div className="task-table-col col-step" onClick={() => handleSort('step_name')} style={{ cursor: 'pointer' }}>
            <span className="task-table-col-text">Step</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-col-sort" />
          </div>
          <div className="task-table-col col-task" onClick={() => handleSort('task_type')} style={{ cursor: 'pointer' }}>
            <span className="task-table-col-text">Task</span>
            <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="task-table-col-sort" />
          </div>
          <div className="task-table-col col-status">
            <span className="task-table-col-text">Status</span>
          </div>
          <div className="task-table-col col-actions" />
        </div>
        {loading && <div style={{ padding: 20, textAlign: 'center' }}>Loading...</div>}
        {!loading && tasks.length === 0 && <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-primary)' }}>No tasks found.</div>}
        {!loading && tasks.map(task => (
          <div key={task.id} className="task-table-row">
            <div className="task-row-client">{task.client_name}</div>
            <div className="task-row-project">{task.project_name}</div>
            <div className="task-row-step">{task.step_name}</div>
            <div className="task-row-type">
              <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
              <span className="task-type-text">{task.task_type}</span>
            </div>
            <div className="task-row-status">
              {task.status === 'completed' ? (
                <button className="status-btn completed" disabled>
                  Completed
                  <img src={`${BASE}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} />
                </button>
              ) : (
                <button className="status-btn" onClick={() => handleComplete(task.id)} disabled={completing === task.id}>
                  {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                </button>
              )}
            </div>
            <div className="task-row-actions" />
          </div>
        ))}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">Showing {(pagination.page - 1) * pagination.page_size + 1}–{Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} results</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select className="pagination-select" value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={pagination.page <= 1} onClick={() => handlePageChange(pagination.page - 1)}>
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 3) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`pagination-btn ${pagination.page === p ? 'active' : ''}`} onClick={() => handlePageChange(p)}>
              <span className={`pagination-page ${pagination.page === p ? 'active' : ''}`}>{p}</span>
            </button>
          ))}
          <button className="pagination-btn" disabled={pagination.page >= pagination.total_pages} onClick={() => handlePageChange(pagination.page + 1)}>
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
    </>
  );
  const renderGroupedView = () => (
    <>
      <div className="grouped-table">
        {loading && <div style={{ padding: 20, textAlign: 'center' }}>Loading...</div>}
        {!loading && groupedData.length === 0 && <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-primary)' }}>No tasks found.</div>}
        {!loading && groupedData.map(client => (
          <div key={client.client_id} className="grouped-client">
            <button className="grouped-client-header" onClick={() => toggleClient(client.client_id)}>
              <img src={`${BASE}/icons/svg-51.svg`} alt="chevron" className={`grouped-chevron ${expandedClients.has(client.client_id) ? '' : 'collapsed'}`} style={{ width: 16, height: 16 }} />
              <span className="grouped-client-name">{client.client_name}</span>
              <span className="grouped-client-meta">{client.project_count} projects · {client.task_count} tasks</span>
            </button>
            {expandedClients.has(client.client_id) && client.projects.map(project => (
              <div key={project.project_id} className="grouped-project">
                <button className="grouped-project-header" onClick={() => toggleProject(project.project_id)}>
                  <img src={`${BASE}/icons/svg-52.svg`} alt="chevron" className={`grouped-chevron ${expandedProjects.has(project.project_id) ? '' : 'collapsed'}`} style={{ width: 14, height: 14 }} />
                  <span className="grouped-project-name">{project.project_name}</span>
                  <span className="grouped-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                </button>
                {expandedProjects.has(project.project_id) && (
                  <>
                    <div className="grouped-task-header">
                      <span className="grouped-task-col-step">STEP</span>
                      <span className="grouped-task-col-task">TASK</span>
                      <span className="grouped-task-col-status">STATUS</span>
                    </div>
                    {project.tasks.map(task => (
                      <div key={task.id} className="grouped-task-row">
                        <span className="grouped-task-step">{task.step_name}</span>
                        <div className="grouped-task-type">
                          <span className={`task-type-dot ${getTaskTypeClass(task.task_type)}`} />
                          <span className="task-type-text">{task.task_type}</span>
                        </div>
                        <div className="grouped-task-status">
                          {task.status === 'completed' ? (
                            <button className="status-btn completed" disabled>
                              Completed
                              <img src={`${BASE}/icons/svg-114.svg`} alt="check" style={{ width: 13, height: 13 }} />
                            </button>
                          ) : (
                            <button className="status-btn" onClick={() => handleComplete(task.id)} disabled={completing === task.id}>
                              {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="pagination-per-page">
            <span className="pagination-text">Clients per page</span>
            <div className="pagination-select-wrapper">
              <select className="pagination-select" value={pagination.page_size} onChange={e => handlePageSizeChange(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </>
  );
  return (
    <div className="main-inner">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-input-icon" />
          <input type="text" className="search-input" placeholder="Search clients, projects or steps..." value={search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <button ref={filterBtnRef} className={`filter-btn ${showFilterPanel || activeFilterCount > 0 ? 'active' : ''}`} onClick={handleFilterToggle}>
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className={`view-toggle-btn ${filters.view === 'flat' ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, view: 'flat', page: 1 }))}>
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className={`view-toggle-btn ${filters.view === 'grouped' ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, view: 'grouped', page: 1 }))}>
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" style={{ width: 16, height: 16 }} />
          </button>
        </div>
        {showFilterPanel && renderFilterPanel()}
      </div>
      {filters.view === 'flat' ? renderFlatView() : renderGroupedView()}
    </div>
  );
}