import React, { useState, useEffect } from 'react';
import { BASE, get_worklist, get_worklist_summary, get_filter_options, mark_task_completed } from '../api-client';
import type { WorklistResponse, WorklistSummaryResponse, FilterOptionsResponse, ClientWithProjects, ProjectWithSteps, TaskResponse, TaskStatusEnum, WorklistParams } from '../types';
import './WorklistPage.css';
const STATUS_COLORS: Record<TaskStatusEnum, string> = {
  review: '#59C0B7',
  completed: '#59C0B7',
  input_required: '#DD3C3C',
  approval: '#8C47D1',
};
const STATUS_LABELS: Record<TaskStatusEnum, string> = {
  review: 'Review',
  completed: 'Completed',
  input_required: 'Input Required',
  approval: 'Approval',
};
type ViewMode = 'hierarchical' | 'flat';
type SortField = 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
type SortOrder = 'asc' | 'desc';
interface FilterState {
  clients: Set<string>;
  projects: Set<string>;
  statuses: Set<string>;
}
const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [summary, setSummary] = useState<WorklistSummaryResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('hierarchical');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>('client_name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [filters, setFilters] = useState<FilterState>({ clients: new Set(), projects: new Set(), statuses: new Set() });
  const [pendingFilters, setPendingFilters] = useState<FilterState>({ clients: new Set(), projects: new Set(), statuses: new Set() });
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await get_filter_options();
        setFilterOptions(options);
      } catch {
        setFilterOptions({ clients: [], projects: [], statuses: [] });
      }
    };
    loadFilterOptions();
  }, []);
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const params: WorklistParams = {
          search,
          page,
          page_size: pageSize,
          view: viewMode,
          sort_by: sortBy,
          order: sortOrder,
        };
        if (filters.clients.size > 0) {
          params.client_id = Array.from(filters.clients)[0];
        }
        if (filters.projects.size > 0) {
          params.project_id = Array.from(filters.projects)[0];
        }
        if (filters.statuses.size > 0) {
          params.status = Array.from(filters.statuses)[0] as TaskStatusEnum;
        }
        const [worklistData, summaryData] = await Promise.all([
          get_worklist(params),
          get_worklist_summary(),
        ]);
        setWorklist(worklistData);
        setSummary(summaryData);
        if (viewMode === 'hierarchical') {
          const clientIds = new Set(worklistData.clients.map(c => c.id));
          const projectIds = new Set(worklistData.clients.flatMap(c => c.projects.map(p => p.id)));
          setExpandedClients(clientIds);
          setExpandedProjects(projectIds);
        }
      } catch {
        setWorklist({ clients: [], tasks: [], pagination: { page: 1, page_size: 10, total_items: 0, total_pages: 0 }, total_tasks: 0, total_clients: 0 });
        setSummary({ total_tasks: 0, total_clients: 0, tasks_by_status: {} });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [search, page, pageSize, viewMode, sortBy, sortOrder, filters]);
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
  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await mark_task_completed(taskId);
      const params: WorklistParams = { search, page, page_size: pageSize, view: viewMode, sort_by: sortBy, order: sortOrder };
      const worklistData = await get_worklist(params);
      setWorklist(worklistData);
    } catch {
      // Error handling silently
    } finally {
      setCompletingTask(null);
    }
  };
  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  };
  const openFilterPanel = () => {
    setPendingFilters({
      clients: new Set(filters.clients),
      projects: new Set(filters.projects),
      statuses: new Set(filters.statuses),
    });
    setShowFilterPanel(true);
  };
  const togglePendingFilter = (type: 'clients' | 'projects' | 'statuses', id: string) => {
    setPendingFilters(prev => {
      const next = { ...prev, [type]: new Set(prev[type]) };
      if (next[type].has(id)) {
        next[type].delete(id);
      } else {
        next[type].add(id);
      }
      return next;
    });
  };
  const toggleAllFilter = (type: 'clients' | 'projects' | 'statuses', allIds: string[]) => {
    setPendingFilters(prev => {
      const isAllSelected = allIds.every(id => prev[type].has(id));
      const next = { ...prev, [type]: new Set<string>() };
      if (!isAllSelected) {
        allIds.forEach(id => next[type].add(id));
      }
      return next;
    });
  };
  const applyFilters = () => {
    setFilters(pendingFilters);
    setShowFilterPanel(false);
    setPage(1);
  };
  const clearAllFilters = () => {
    setPendingFilters({ clients: new Set(), projects: new Set(), statuses: new Set() });
  };
  const getActiveFilterCount = () => {
    return pendingFilters.clients.size + pendingFilters.projects.size + pendingFilters.statuses.size;
  };
  const renderStatusPill = (task: TaskResponse) => {
    if (task.status === 'completed') {
      return (
        <div className="status-completed-pill">
          <span>Completed</span>
          <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13 }} />
        </div>
      );
    }
    return (
      <button
        className="mark-complete-btn"
        onClick={() => handleMarkComplete(task.id)}
        disabled={completingTask === task.id}
      >
        {completingTask === task.id ? 'Marking...' : 'Mark as Completed'}
      </button>
    );
  };
  const renderTaskRow = (task: TaskResponse) => (
    <div key={task.id} className="task-row">
      <div className="task-step-col">
        <span className="task-step-name">{task.step_name}</span>
      </div>
      <div className="task-status-col">
        <span className="status-dot" style={{ backgroundColor: STATUS_COLORS[task.status] }} />
        <span className="status-label">{STATUS_LABELS[task.status]}</span>
      </div>
      <div className="task-action-col">
        {renderStatusPill(task)}
      </div>
    </div>
  );
  const renderProject = (project: ProjectWithSteps) => {
    const isExpanded = expandedProjects.has(project.id);
    const allTasks = project.steps.flatMap(s => s.tasks);
    return (
      <div key={project.id} className="project-container">
        <button className="project-header" onClick={() => toggleProject(project.id)}>
          <img src={`${BASE}/icons/svg-4.svg`} alt="" className={`chevron-icon ${isExpanded ? 'expanded' : ''}`} style={{ width: 14, height: 14 }} />
          <span className="project-name">{project.project_name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <>
            <div className="table-header">
              <div className="header-step">STEP</div>
              <div className="header-task">TASK</div>
              <div className="header-status">STATUS</div>
              <div className="header-action" />
            </div>
            <div className="task-list">
              {allTasks.map(task => renderTaskRow(task))}
            </div>
          </>
        )}
      </div>
    );
  };
  const renderClient = (client: ClientWithProjects) => {
    const isExpanded = expandedClients.has(client.id);
    return (
      <div key={client.id} className="client-container">
        <button className="client-header" onClick={() => toggleClient(client.id)}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="" className={`chevron-icon ${isExpanded ? 'expanded' : ''}`} style={{ width: 16, height: 16 }} />
          <span className="client-name">{client.client_name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="client-projects">
            {client.projects.map(project => renderProject(project))}
          </div>
        )}
      </div>
    );
  };
  const renderHierarchicalView = () => (
    <div className="worklist-content">
      {loading ? (
        <div className="loading-state">Loading worklist...</div>
      ) : worklist && worklist.clients.length > 0 ? (
        worklist.clients.map(client => renderClient(client))
      ) : (
        <div className="empty-state">No tasks found.</div>
      )}
    </div>
  );
  const renderSortableHeader = (field: SortField, label: string, width: string) => (
    <button className="flat-header-btn" onClick={() => handleSort(field)} style={{ width }}>
      <span>{label}</span>
      <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
    </button>
  );
  const renderFlatTableRow = (task: TaskResponse) => (
    <div key={task.id} className="flat-table-row">
      <div className="flat-col client-col">
        <span className="flat-client-name">{task.client_name}</span>
      </div>
      <div className="flat-col project-col">
        <span className="flat-project-name">{task.project_name}</span>
      </div>
      <div className="flat-col step-col">
        <span className="flat-step-name">{task.step_name}</span>
      </div>
      <div className="flat-col task-col">
        <span className="status-dot" style={{ backgroundColor: STATUS_COLORS[task.status] }} />
        <span className="flat-task-status">{STATUS_LABELS[task.status]}</span>
      </div>
      <div className="flat-col status-col">
        {renderStatusPill(task)}
      </div>
    </div>
  );
  const renderFlatView = () => (
    <div className="worklist-content flat-view">
      <div className="flat-table-header">
        {renderSortableHeader('client_name', 'Client', '265px')}
        {renderSortableHeader('project_name', 'Project', '265px')}
        {renderSortableHeader('step_name', 'Step', '221px')}
        {renderSortableHeader('task_name', 'Task', '220px')}
        <div className="flat-header-status" style={{ width: '160px' }}>
          <span>Status</span>
        </div>
        <div style={{ width: '40px' }} />
      </div>
      {loading ? (
        <div className="loading-state">Loading worklist...</div>
      ) : worklist && worklist.tasks.length > 0 ? (
        worklist.tasks.map(task => renderFlatTableRow(task))
      ) : (
        <div className="empty-state">No tasks found.</div>
      )}
    </div>
  );
  const renderFilterPanel = () => {
    if (!showFilterPanel || !filterOptions) return null;
    const clientIds = filterOptions.clients.map(c => c.id);
    const projectIds = filterOptions.projects.map(p => p.id);
    const statusValues = filterOptions.statuses.map(s => s.value);
    const allClientsSelected = clientIds.length > 0 && clientIds.every(id => pendingFilters.clients.has(id));
    const allProjectsSelected = projectIds.length > 0 && projectIds.every(id => pendingFilters.projects.has(id));
    const allStatusesSelected = statusValues.length > 0 && statusValues.every(v => pendingFilters.statuses.has(v));
    return (
      <>
        <div className="filter-overlay" onClick={() => setShowFilterPanel(false)} />
        <div className="filter-panel">
          <div className="filter-panel-header">
            <span className="filter-panel-title">Filters</span>
          </div>
          <div className="filter-panel-divider" />
          <div className="filter-panel-content">
            <div className="filter-section">
              <span className="filter-section-label">CLIENT</span>
              <div className="filter-options">
                <label className="filter-checkbox-label">
                  <div className={`filter-checkbox ${allClientsSelected ? 'checked' : ''}`} onClick={() => toggleAllFilter('clients', clientIds)}>
                    {allClientsSelected && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                  </div>
                  <span>All</span>
                </label>
                {filterOptions.clients.map(client => (
                  <label key={client.id} className="filter-checkbox-label">
                    <div className={`filter-checkbox ${pendingFilters.clients.has(client.id) ? 'checked' : ''}`} onClick={() => togglePendingFilter('clients', client.id)}>
                      {pendingFilters.clients.has(client.id) && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                    </div>
                    <span>{client.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section-divider" />
            <div className="filter-section">
              <span className="filter-section-label">PROJECT</span>
              <div className="filter-options">
                <label className="filter-checkbox-label">
                  <div className={`filter-checkbox ${allProjectsSelected ? 'checked' : ''}`} onClick={() => toggleAllFilter('projects', projectIds)}>
                    {allProjectsSelected && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                  </div>
                  <span>All</span>
                </label>
                {filterOptions.projects.map(project => (
                  <label key={project.id} className="filter-checkbox-label">
                    <div className={`filter-checkbox ${pendingFilters.projects.has(project.id) ? 'checked' : ''}`} onClick={() => togglePendingFilter('projects', project.id)}>
                      {pendingFilters.projects.has(project.id) && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                    </div>
                    <span>{project.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-section-divider" />
            <div className="filter-section">
              <span className="filter-section-label">TASK</span>
              <div className="filter-options">
                <label className="filter-checkbox-label">
                  <div className={`filter-checkbox ${allStatusesSelected ? 'checked' : ''}`} onClick={() => toggleAllFilter('statuses', statusValues)}>
                    {allStatusesSelected && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                  </div>
                  <span>All</span>
                </label>
                {filterOptions.statuses.map(status => (
                  <label key={status.value} className="filter-checkbox-label">
                    <div className={`filter-checkbox ${pendingFilters.statuses.has(status.value) ? 'checked' : ''}`} onClick={() => togglePendingFilter('statuses', status.value)}>
                      {pendingFilters.statuses.has(status.value) && <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 9, height: 7 }} />}
                    </div>
                    <span>{status.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="filter-panel-divider" />
          <div className="filter-panel-footer">
            <button className="filter-clear-btn" onClick={clearAllFilters}>Clear All</button>
            <button className="filter-apply-btn" onClick={applyFilters}>Apply({getActiveFilterCount()})</button>
          </div>
        </div>
      </>
    );
  };
  const renderPagination = () => {
    if (!worklist) return null;
    const { pagination, total_tasks } = worklist;
    const startItem = (pagination.page - 1) * pagination.page_size + 1;
    const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
    return (
      <div className="worklist-footer">
        <div className="footer-left">
          <span className="results-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
          <div className="page-size-control">
            <span className="page-size-label">Results per page</span>
            <div className="page-size-select">
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <img src={`${BASE}/icons/image.svg`} alt="" className="select-chevron" style={{ width: 12, height: 12 }} />
            </div>
          </div>
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn prev" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
            <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" style={{ width: 16, height: 16 }} />
          </button>
          {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map(p => (
            <button key={p} className={`pagination-btn num ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>
              {p}
            </button>
          ))}
          <button className="pagination-btn next" disabled={page === pagination.total_pages} onClick={() => setPage(p => p + 1)}>
            <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
    );
  };
  const renderHierarchicalFooter = () => (
    <div className="worklist-footer">
      <div className="footer-summary">
        <span className="summary-text">{summary?.total_tasks || 0} tasks across {summary?.total_clients || 0} clients</span>
        <div className="page-size-control">
          <span className="page-size-label">Clients per page</span>
          <div className="page-size-select">
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <img src={`${BASE}/icons/image.svg`} alt="" className="select-chevron" style={{ width: 12, height: 12 }} />
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-controls">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="search-input"
          />
        </div>
        <button className="filter-btn" type="button" onClick={openFilterPanel}>
          <div className="filter-icon-wrapper" />
        </button>
        <div className="view-toggle">
          <button className={`view-btn ${viewMode === 'flat' ? 'active' : ''}`} type="button" onClick={() => { setViewMode('flat'); setPage(1); }}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="List view" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-divider" />
          <button className={`view-btn ${viewMode === 'hierarchical' ? 'active' : ''}`} type="button" onClick={() => { setViewMode('hierarchical'); setPage(1); }}>
            <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchical view" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {viewMode === 'hierarchical' ? renderHierarchicalView() : renderFlatView()}
      {viewMode === 'flat' ? renderPagination() : renderHierarchicalFooter()}
      {renderFilterPanel()}
    </div>
  );
};
export default WorklistPage;