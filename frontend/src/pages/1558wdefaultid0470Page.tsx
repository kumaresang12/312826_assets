import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, get_tasks_grouped, complete_task, get_clients, get_projects } from '../api-client';
import type { Task, TaskListParams, PaginationMeta, TaskGroupedClient, Client, Project } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
type SortKey = 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'status' | 'created_at';
interface FilterState {
  client_id: string[];
  project_id: string[];
  task_type: string[];
  status: string;
}
export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groupedData, setGroupedData] = useState<TaskGroupedClient[]>([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [totalClients, setTotalClients] = useState(0);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    client_id: [],
    project_id: [],
    task_type: [],
    status: ''
  });
  const [tempFilters, setTempFilters] = useState<FilterState>({
    client_id: [],
    project_id: [],
    task_type: [],
    status: ''
  });
  useEffect(() => {
    get_clients({ page_size: 100 }).then(r => setClients(r.items)).catch(() => {});
    get_projects({ page_size: 100 }).then(r => setProjects(r.items)).catch(() => {});
  }, []);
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
  const loadGroupedTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_tasks_grouped(params);
      setGroupedData(res.clients);
      setTotalTasks(res.total_tasks);
      setTotalClients(res.total_clients);
      setPagination(res.pagination);
      const allClientIds = new Set(res.clients.map(c => c.client_id));
      const allProjectIds = new Set(res.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const params: TaskListParams = {
      search,
      sort_by: sortBy,
      order: sortOrder,
      page: currentPage,
      page_size: pageSize,
      view: viewMode,
      client_id: filters.client_id.length > 0 ? filters.client_id : undefined,
      project_id: filters.project_id.length > 0 ? filters.project_id : undefined,
      task_type: filters.task_type.length > 0 ? filters.task_type : undefined,
      status: filters.status || undefined
    };
    if (viewMode === 'flat') {
      loadTasks(params);
    } else {
      loadGroupedTasks(params);
    }
  }, [sortBy, sortOrder, currentPage, pageSize, viewMode, loadTasks, loadGroupedTasks, search, filters]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };
  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      } else {
        setGroupedData(prev => prev.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === taskId ? updated : t)
          }))
        })));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= pagination.total_pages) {
      setCurrentPage(page);
    }
  };
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };
  const handleViewModeChange = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    setCurrentPage(1);
  };
  const toggleClient = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };
  const getTaskDotClass = (taskType: string) => {
    switch (taskType) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };
  const handleFilterOpen = () => {
    setTempFilters({ ...filters });
    setIsFilterOpen(true);
  };
  const handleFilterClose = () => {
    setIsFilterOpen(false);
  };
  const handleFilterReset = () => {
    setTempFilters({
      client_id: [],
      project_id: [],
      task_type: [],
      status: ''
    });
  };
  const handleFilterApply = () => {
    setFilters({ ...tempFilters });
    setCurrentPage(1);
    setIsFilterOpen(false);
  };
  const toggleTempFilterTaskType = (type: string) => {
    setTempFilters(prev => ({
      ...prev,
      task_type: prev.task_type.includes(type)
        ? prev.task_type.filter(t => t !== type)
        : [...prev.task_type, type]
    }));
  };
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  const renderGroupedView = () => (
    <div className="grouped-container">
      {groupedData.map((client) => (
        <div key={client.client_id} className="client-accordion">
          <button className="client-header" onClick={() => toggleClient(client.client_id)}>
            <svg className={`client-chevron ${expandedClients.has(client.client_id) ? 'open' : ''}`} width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 6L8 10L12 6" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
            </svg>
            <span className="client-name">{client.client_name}</span>
            <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
          </button>
          {expandedClients.has(client.client_id) && client.projects.map((project) => (
            <div key={project.project_id} className="project-accordion">
              <button className="project-header" onClick={() => toggleProject(project.project_id)}>
                <svg className={`project-chevron ${expandedProjects.has(project.project_id) ? 'open' : ''}`} width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M4 5L7 9L10 5" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
                </svg>
                <span className="project-name">{project.project_name}</span>
                <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
              </button>
              {expandedProjects.has(project.project_id) && (
                <>
                  <div className="task-table-header">
                    <div className="task-table-header-cell col-step-grouped">STEP</div>
                    <div className="task-table-header-cell col-task-grouped">TASK</div>
                    <div className="task-table-header-cell col-status-grouped">STATUS</div>
                  </div>
                  {project.tasks.map((task) => (
                    <div key={task.id} className="task-row">
                      <div className="task-row-step">{task.step_name}</div>
                      <div className="task-row-type">
                        <span className={`task-dot ${getTaskDotClass(task.task_type)}`}></span>
                        <span className="task-label">{task.task_type}</span>
                      </div>
                      <div className="task-row-status">
                        {task.status === 'completed' ? (
                          <span className="btn-completed">Completed</span>
                        ) : (
                          <button
                            className="btn-complete"
                            onClick={() => handleComplete(task.id)}
                            disabled={completing === task.id}
                          >
                            {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                          </button>
                        )}
                      </div>
                      <div className="task-row-actions"></div>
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
  const renderFlatView = () => (
    <div className="table-container">
      <div className="table-header">
        <button className="table-header-cell col-client" onClick={() => handleSort('client_name')}>
          Client
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 8L1 2H8 2V8 2" stroke="#75787A" strokeWidth="1"/>
            <path d="M3 2V10" stroke="#75787A" strokeWidth="1"/>
            <path d="M8 2V10" stroke="#75787A" strokeWidth="1"/>
          </svg>
        </button>
        <button className="table-header-cell col-project" onClick={() => handleSort('project_name')}>
          Project
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 8L1 2H8 2V8 2" stroke="#75787A" strokeWidth="1"/>
            <path d="M3 2V10" stroke="#75787A" strokeWidth="1"/>
            <path d="M8 2V10" stroke="#75787A" strokeWidth="1"/>
          </svg>
        </button>
        <button className="table-header-cell col-step" onClick={() => handleSort('step_name')}>
          Step
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 8L1 2H8 2V8 2" stroke="#75787A" strokeWidth="1"/>
            <path d="M3 2V10" stroke="#75787A" strokeWidth="1"/>
            <path d="M8 2V10" stroke="#75787A" strokeWidth="1"/>
          </svg>
        </button>
        <button className="table-header-cell col-task" onClick={() => handleSort('task_type')}>
          Task
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M6 8L1 2H8 2V8 2" stroke="#75787A" strokeWidth="1"/>
            <path d="M3 2V10" stroke="#75787A" strokeWidth="1"/>
            <path d="M8 2V10" stroke="#75787A" strokeWidth="1"/>
          </svg>
        </button>
        <div className="table-header-cell col-status">Status</div>
        <div className="table-header-cell col-actions"></div>
      </div>
      {tasks.map((task) => (
        <div key={task.id} className="table-row">
          <div className="col-client">
            <span className="cell-client">{task.client_name}</span>
          </div>
          <div className="col-project">
            <span className="cell-text">{task.project_name}</span>
          </div>
          <div className="col-step">
            <span className="cell-text">{task.step_name}</span>
          </div>
          <div className="col-task">
            <div className="task-type">
              <span className={`task-dot ${getTaskDotClass(task.task_type)}`}></span>
              <span className="task-label">{task.task_type}</span>
            </div>
          </div>
          <div className="col-status">
            <div className="status-cell">
              {task.status === 'completed' ? (
                <span className="btn-completed">
                  Completed
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M2 7L5 10" stroke="#59C0B7" strokeWidth="1" strokeLinecap="round"/>
                    <path d="M5 10L11 4" stroke="#59C0B7" strokeWidth="1" strokeLinecap="round"/>
                  </svg>
                </span>
              ) : (
                <button
                  className="btn-complete"
                  onClick={() => handleComplete(task.id)}
                  disabled={completing === task.id}
                >
                  {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                </button>
              )}
            </div>
          </div>
          <div className="col-actions"></div>
        </div>
      ))}
    </div>
  );
  const renderFilterPanel = () => (
    <div className="filter-panel-overlay" onClick={handleFilterClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-panel-header">
          <span className="filter-panel-title">Filters</span>
        </div>
        <div className="filter-panel-content">
          <div className="filter-row">
            <div className="filter-group small">
              <label className="filter-label">Client</label>
              <select
                className="filter-select"
                value={tempFilters.client_id[0] || ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  client_id: e.target.value ? [e.target.value] : []
                }))}
              >
                <option value="">All clients</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group medium">
              <label className="filter-label">Project</label>
              <select
                className="filter-select"
                value={tempFilters.project_id[0] || ''}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  project_id: e.target.value ? [e.target.value] : []
                }))}
              >
                <option value="">All projects</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group medium">
              <label className="filter-label">Status</label>
              <select
                className="filter-select"
                value={tempFilters.status}
                onChange={(e) => setTempFilters(prev => ({
                  ...prev,
                  status: e.target.value
                }))}
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="filter-row">
            <div className="filter-group">
              <label className="filter-label">Task Type</label>
              <div className="filter-checkbox-group">
                {TASK_TYPE_OPTIONS.map(type => (
                  <div
                    key={type}
                    className="filter-checkbox-item"
                    onClick={() => toggleTempFilterTaskType(type)}
                  >
                    <div className={`filter-checkbox ${tempFilters.task_type.includes(type) ? 'checked' : ''}`}>
                      {tempFilters.task_type.includes(type) && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M2 5L4 7L8 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    <span className="filter-checkbox-label">{type}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="filter-panel-actions">
          <button className="filter-btn-reset" onClick={handleFilterReset}>Reset</button>
          <button className="filter-btn-apply" onClick={handleFilterApply}>Apply Filters</button>
        </div>
      </div>
    </div>
  );
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-container">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="2" y="2" width="11" height="11" rx="5.5" stroke="#75787A" strokeWidth="1"/>
            <path d="M11 11L14 14" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <button className={`filter-btn ${isFilterOpen ? 'active' : ''}`} onClick={handleFilterOpen}>
          <img src={`${BASE}/icons/filter.svg`} alt="filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className={`view-btn ${viewMode === 'flat' ? 'active' : ''}`} onClick={() => handleViewModeChange('flat')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4H14" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1" strokeLinecap="round"/>
              <path d="M2 8H14" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1" strokeLinecap="round"/>
              <path d="M2 12H14" stroke={viewMode === 'flat' ? '#1B203C' : '#75787A'} strokeWidth="1" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="view-divider"></div>
          <button className={`view-btn ${viewMode === 'grouped' ? 'active' : ''}`} onClick={() => handleViewModeChange('grouped')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="11" y="11" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <rect x="1" y="11" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <rect x="6" y="1" width="4" height="4" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <path d="M3 8V11" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <path d="M8 5V8" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <path d="M13 8V11" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
              <path d="M3 8H13" stroke={viewMode === 'grouped' ? '#1B203C' : '#75787A'} strokeWidth="1"/>
            </svg>
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : viewMode === 'grouped' ? (
        groupedData.length === 0 ? (
          <div className="empty-state">No tasks found.</div>
        ) : (
          renderGroupedView()
        )
      ) : tasks.length === 0 ? (
        <div className="empty-state">No tasks found.</div>
      ) : (
        renderFlatView()
      )}
      {viewMode === 'grouped' ? (
        <div className="grouped-pagination">
          <span className="grouped-pagination-info">{totalTasks} tasks across {totalClients} clients</span>
          <div className="grouped-page-size">
            <span className="grouped-page-size-label">Clients per page</span>
            <div className="grouped-page-size-select" onClick={() => {
              const sizes = [10, 25, 50];
              const currentIdx = sizes.indexOf(pageSize);
              const nextIdx = (currentIdx + 1) % sizes.length;
              handlePageSizeChange(sizes[nextIdx]);
            }}>
              <span className="grouped-page-size-value">{pageSize}</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M3 4L6 7L9 4" stroke="#666666" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
        </div>
      ) : (
        <div className="pagination-container">
          <div className="pagination-info">
            <span className="pagination-text">
              Showing {startItem}–{endItem} of {pagination.total_items} results
            </span>
            <div className="page-size-container">
              <span className="pagination-text">Results per page</span>
              <div className="page-size-select" onClick={() => {
                const sizes = [10, 25, 50];
                const currentIdx = sizes.indexOf(pageSize);
                const nextIdx = (currentIdx + 1) % sizes.length;
                handlePageSizeChange(sizes[nextIdx]);
              }}>
                <span className="page-size-value">{pageSize}</span>
                <svg className="page-size-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M3 4.5L6 7.5L9 4.5" stroke="#666666" strokeWidth="1" strokeLinecap="round"/>
                </svg>
              </div>
            </div>
          </div>
          <div className="pagination-controls">
            <button
              className="page-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M10 4L6 8L10 12" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </button>
            {Array.from({ length: Math.min(pagination.total_pages, 2) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`page-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
            <button
              className="page-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === pagination.total_pages}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 4L10 8L6 12" stroke="#75787A" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {isFilterOpen && renderFilterPanel()}
    </>
  );
}