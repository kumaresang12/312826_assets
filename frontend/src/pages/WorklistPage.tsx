import { useState, useEffect } from 'react';
import { BASE, get_worklist, get_filter_options, complete_task, export_worklist } from '../api-client';
import type { WorklistResponse, FilterOptionsResponse, WorklistClientItem, WorklistProjectItem, TaskResponse, WorklistParams, TaskStatusEnum } from '../types';
interface ExpandedState {
  clients: Record<string, boolean>;
  projects: Record<string, boolean>;
}
interface FilterSelections {
  clients: Set<string>;
  projects: Set<string>;
  statuses: Set<string>;
}
type ViewMode = 'hierarchical' | 'flat';
type SortKey = 'client_name' | 'project_name' | 'step_name' | 'name' | 'status';
type SortDirection = 'asc' | 'desc';
interface SortState {
  key: SortKey;
  direction: SortDirection;
}
export default function WorklistPage() {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [tempFilters, setTempFilters] = useState<FilterSelections>({ clients: new Set(), projects: new Set(), statuses: new Set() });
  const [appliedFilters, setAppliedFilters] = useState<FilterSelections>({ clients: new Set(), projects: new Set(), statuses: new Set() });
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ExpandedState>({ clients: {}, projects: {} });
  const [viewMode, setViewMode] = useState<ViewMode>('flat');
  const [sortState, setSortState] = useState<SortState>({ key: 'client_name', direction: 'asc' });
  useEffect(() => {
    loadData();
    loadFilterOptions();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_worklist({ view: viewMode, page_size: pageSize, page: currentPage, ...params });
      setData(result);
      const newExpanded: ExpandedState = { clients: {}, projects: {} };
      result.items.forEach(c => {
        newExpanded.clients[c.client.id] = true;
        c.projects.forEach(p => {
          newExpanded.projects[p.project.id] = true;
        });
      });
      setExpanded(newExpanded);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadFilterOptions = async () => {
    try {
      const opts = await get_filter_options();
      setFilterOptions(opts);
    } catch (e) {
      console.error('Failed to load filter options:', e);
    }
  };
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };
  const handleSearchSubmit = () => {
    loadData({ search });
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearchSubmit();
  };
  const toggleClient = (clientId: string) => {
    setExpanded(prev => ({
      ...prev,
      clients: { ...prev.clients, [clientId]: !prev.clients[clientId] }
    }));
  };
  const toggleProject = (projectId: string) => {
    setExpanded(prev => ({
      ...prev,
      projects: { ...prev.projects, [projectId]: !prev.projects[projectId] }
    }));
  };
  const handleComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setToast('Task marked as completed');
      loadData({ search });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };
  const handleExport = async () => {
    try {
      const blob = await export_worklist('csv');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'worklist.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export downloaded');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openFilterPanel = () => {
    setTempFilters({
      clients: new Set(appliedFilters.clients),
      projects: new Set(appliedFilters.projects),
      statuses: new Set(appliedFilters.statuses)
    });
    setFilterPanelOpen(true);
  };
  const applyFilters = () => {
    setAppliedFilters({
      clients: new Set(tempFilters.clients),
      projects: new Set(tempFilters.projects),
      statuses: new Set(tempFilters.statuses)
    });
    setFilterPanelOpen(false);
    loadData({ search });
  };
  const clearFilters = () => {
    setTempFilters({ clients: new Set(), projects: new Set(), statuses: new Set() });
  };
  const toggleTempFilter = (category: 'clients' | 'projects' | 'statuses', id: string) => {
    setTempFilters(prev => {
      const newSet = new Set(prev[category]);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return { ...prev, [category]: newSet };
    });
  };
  const toggleAllFilter = (category: 'clients' | 'projects' | 'statuses') => {
    setTempFilters(prev => ({ ...prev, [category]: new Set() }));
  };
  const isAllSelected = (category: 'clients' | 'projects' | 'statuses') => tempFilters[category].size === 0;
  const filterCount = tempFilters.clients.size + tempFilters.projects.size + tempFilters.statuses.size;
  const getStatusColor = (status: TaskStatusEnum): string => {
    switch (status) {
      case 'Review': return 'var(--color-status-review)';
      case 'Approval': return 'var(--color-status-approval)';
      case 'Input Required': return 'var(--color-status-input-required)';
      case 'Completed': return 'var(--color-status-review)';
      default: return 'var(--color-primary)';
    }
  };
  const handleSort = (key: SortKey) => {
    setSortState(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };
  const getFlatTasks = (): TaskResponse[] => {
    if (data?.flat_items && data.flat_items.length > 0) {
      return data.flat_items;
    }
    const tasks: TaskResponse[] = [];
    data?.items.forEach(clientItem => {
      clientItem.projects.forEach(projectItem => {
        projectItem.steps.forEach(step => {
          step.tasks.forEach(task => {
            tasks.push(task);
          });
        });
      });
    });
    return tasks;
  };
  const getSortedFlatTasks = (): TaskResponse[] => {
    const tasks = getFlatTasks();
    return [...tasks].sort((a, b) => {
      let aVal: string;
      let bVal: string;
      switch (sortState.key) {
        case 'client_name': aVal = a.client_name; bVal = b.client_name; break;
        case 'project_name': aVal = a.project_name; bVal = b.project_name; break;
        case 'step_name': aVal = a.step_name; bVal = b.step_name; break;
        case 'name': aVal = a.name; bVal = b.name; break;
        case 'status': aVal = a.status; bVal = b.status; break;
        default: aVal = a.client_name; bVal = b.client_name;
      }
      const cmp = aVal.localeCompare(bVal);
      return sortState.direction === 'asc' ? cmp : -cmp;
    });
  };
  const renderTaskRow = (task: TaskResponse, stepName: string) => {
    const isCompleted = task.status === 'Completed';
    const canComplete = task.can_complete !== false && !isCompleted;
    return (
      <div key={task.id} className="worklist-task-row">
        <div className="worklist-task-step">{stepName}</div>
        <div className="worklist-task-status">
          <span className="status-dot" style={{ background: getStatusColor(task.status) }} />
          <span className="status-label">{task.status}</span>
        </div>
        <div className="worklist-task-action">
          {isCompleted ? (
            <span className="completed-badge">Completed</span>
          ) : (
            <button
              className="mark-complete-btn"
              onClick={() => handleComplete(task.id)}
              disabled={completingTask === task.id || !canComplete}
            >
              {completingTask === task.id ? 'Completing...' : 'Mark as Completed'}
            </button>
          )}
        </div>
      </div>
    );
  };
  const renderProject = (projectItem: WorklistProjectItem) => {
    const isExpanded = expanded.projects[projectItem.project.id];
    return (
      <div key={projectItem.project.id} className="worklist-project">
        <button className="worklist-project-header" onClick={() => toggleProject(projectItem.project.id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt=""
            className="chevron-icon"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="project-name">{projectItem.project.name}</span>
          <span className="project-meta">{projectItem.project.step_count} steps · {projectItem.project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="worklist-project-content">
            <div className="worklist-table-header">
              <div className="worklist-col-step">STEP</div>
              <div className="worklist-col-task">TASK</div>
              <div className="worklist-col-status">STATUS</div>
            </div>
            {projectItem.steps.map(step =>
              step.tasks.map(task => renderTaskRow(task, step.name))
            )}
          </div>
        )}
      </div>
    );
  };
  const renderClient = (clientItem: WorklistClientItem) => {
    const isExpanded = expanded.clients[clientItem.client.id];
    return (
      <div key={clientItem.client.id} className="worklist-client">
        <button className="worklist-client-header" onClick={() => toggleClient(clientItem.client.id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt=""
            className="chevron-icon"
            style={{ transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
          />
          <span className="client-name">{clientItem.client.name}</span>
          <span className="client-meta">{clientItem.client.project_count} projects · {clientItem.client.task_count} tasks</span>
        </button>
        {isExpanded && (
          <div className="worklist-client-content">
            {clientItem.projects.map(p => renderProject(p))}
          </div>
        )}
      </div>
    );
  };
  const renderSortableHeader = (key: SortKey, label: string) => {
    const isActive = sortState.key === key;
    return (
      <button className="flat-table-header-btn" onClick={() => handleSort(key)}>
        <span>{label}</span>
        <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12, opacity: isActive ? 1 : 0.5 }} />
      </button>
    );
  };
  const renderFlatTaskRow = (task: TaskResponse) => {
    const isCompleted = task.status === 'Completed';
    const canComplete = task.can_complete !== false && !isCompleted;
    return (
      <div key={task.id} className="flat-table-row">
        <div className="flat-table-cell flat-col-client">
          <span className="flat-cell-text-bold">{task.client_name}</span>
        </div>
        <div className="flat-table-cell flat-col-project">
          <span className="flat-cell-text">{task.project_name}</span>
        </div>
        <div className="flat-table-cell flat-col-step">
          <span className="flat-cell-text">{task.step_name}</span>
        </div>
        <div className="flat-table-cell flat-col-task">
          <div className="flat-status-wrapper">
            <span className="status-dot" style={{ background: getStatusColor(task.status) }} />
            <span className="flat-cell-text">{task.status}</span>
          </div>
        </div>
        <div className="flat-table-cell flat-col-action">
          {isCompleted ? (
            <div className="completed-badge-flat">
              <span>Completed</span>
              <img src={`${BASE}/icons/svg-66.svg`} alt="" style={{ width: 13, height: 13 }} />
            </div>
          ) : (
            <button
              className="mark-complete-btn"
              onClick={() => handleComplete(task.id)}
              disabled={completingTask === task.id || !canComplete}
            >
              {completingTask === task.id ? 'Completing...' : 'Mark as Completed'}
            </button>
          )}
        </div>
      </div>
    );
  };
  const renderFlatView = () => {
    const sortedTasks = getSortedFlatTasks();
    return (
      <div className="flat-table-container">
        <div className="flat-table-header">
          <div className="flat-table-header-cell flat-col-client">
            {renderSortableHeader('client_name', 'Client')}
          </div>
          <div className="flat-table-header-cell flat-col-project">
            {renderSortableHeader('project_name', 'Project')}
          </div>
          <div className="flat-table-header-cell flat-col-step">
            {renderSortableHeader('step_name', 'Step')}
          </div>
          <div className="flat-table-header-cell flat-col-task">
            {renderSortableHeader('status', 'Task')}
          </div>
          <div className="flat-table-header-cell flat-col-status">
            <span className="flat-header-text">Status</span>
          </div>
          <div className="flat-table-header-cell flat-col-action"></div>
        </div>
        <div className="flat-table-body">
          {sortedTasks.length === 0 ? (
            <div className="worklist-empty">No tasks found.</div>
          ) : (
            sortedTasks.map(task => renderFlatTaskRow(task))
          )}
        </div>
      </div>
    );
  };
  const renderHierarchicalView = () => {
    if (!data) return null;
    return (
      <>
        {data.items.length === 0 ? (
          <div className="worklist-empty">No tasks found.</div>
        ) : (
          data.items.map(clientItem => renderClient(clientItem))
        )}
      </>
    );
  };
  const totalPages = data?.pagination?.total_pages || 1;
  const totalItems = data?.pagination?.total_items || 0;
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  return (
    <div className="worklist-page">
      <div className="worklist-container">
        <div className="worklist-header">
          <h1 className="worklist-title">My Worklist</h1>
          <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-toolbar">
          <div className="worklist-search">
            <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="search-icon" />
            <input
              type="text"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={handleSearch}
              onKeyDown={handleKeyDown}
              className="search-input"
            />
          </div>
          <button className="filter-btn" onClick={openFilterPanel} style={{ border: '1px solid var(--color-secondary)' }}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.5 2.25H1.5L7.5 9.345V14.25L10.5 15.75V9.345L16.5 2.25Z" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
              onClick={() => { setViewMode('flat'); loadData({ search, view: 'flat' }); }}
            >
              <img src={`${BASE}/icons/svg-59.svg`} alt="List view" style={{ width: 16, height: 16 }} />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`}
              onClick={() => { setViewMode('hierarchical'); loadData({ search, view: 'hierarchical' }); }}
            >
              <img src={`${BASE}/icons/svg-60.svg`} alt="Hierarchy view" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="worklist-content">
          {loading && <div className="worklist-loading">Loading...</div>}
          {error && <div className="worklist-error">{error}</div>}
          {!loading && !error && data && (
            viewMode === 'flat' ? renderFlatView() : renderHierarchicalView()
          )}
        </div>
        {data && (
          <div className="worklist-footer">
            <div className="worklist-pagination-container">
              <div className="worklist-pagination-info">
                <span className="summary-text">Showing {startItem}–{endItem} of {totalItems} results</span>
                <div className="page-size-selector">
                  <span className="page-size-label">Results per page</span>
                  <div className="page-size-select-wrapper">
                    <select
                      className="page-size-select"
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                        loadData({ search, page_size: Number(e.target.value), page: 1 });
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                    <img src={`${BASE}/icons/image-1.svg`} alt="" className="page-size-chevron" />
                  </div>
                </div>
              </div>
              <div className="worklist-pagination-controls">
                <button
                  className="pagination-btn pagination-prev"
                  disabled={currentPage === 1}
                  onClick={() => { setCurrentPage(p => p - 1); loadData({ search, page: currentPage - 1 }); }}
                >
                  <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" style={{ width: 16, height: 16 }} />
                </button>
                {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    className={`pagination-btn pagination-page ${currentPage === page ? 'active' : ''}`}
                    onClick={() => { setCurrentPage(page); loadData({ search, page }); }}
                  >
                    {page}
                  </button>
                ))}
                <button
                  className="pagination-btn pagination-next"
                  disabled={currentPage === totalPages}
                  onClick={() => { setCurrentPage(p => p + 1); loadData({ search, page: currentPage + 1 }); }}
                >
                  <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {filterPanelOpen && (
        <div className="filter-overlay" onClick={() => setFilterPanelOpen(false)}>
          <div className="filter-panel-new" onClick={(e) => e.stopPropagation()}>
            <div className="filter-panel-new-header">
              <span className="filter-panel-new-title">Filters</span>
            </div>
            <div className="filter-panel-new-divider" />
            <div className="filter-panel-new-body">
              <div className="filter-columns">
                <div className="filter-column">
                  <div className="filter-column-label">CLIENT</div>
                  <div className="filter-column-options">
                    <label className="filter-checkbox-new" onClick={() => toggleAllFilter('clients')}>
                      <span className={`checkbox-box ${isAllSelected('clients') ? 'checked' : ''}`}>
                        {isAllSelected('clients') && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                      </span>
                      <span className="checkbox-label">All</span>
                    </label>
                    {filterOptions?.clients.map(c => (
                      <label key={c.id} className="filter-checkbox-new" onClick={() => toggleTempFilter('clients', c.id)}>
                        <span className={`checkbox-box ${tempFilters.clients.has(c.id) ? 'checked' : ''}`}>
                          {tempFilters.clients.has(c.id) && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                        </span>
                        <span className="checkbox-label">{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-column-divider" />
                <div className="filter-column">
                  <div className="filter-column-label">PROJECT</div>
                  <div className="filter-column-options">
                    <label className="filter-checkbox-new" onClick={() => toggleAllFilter('projects')}>
                      <span className={`checkbox-box ${isAllSelected('projects') ? 'checked' : ''}`}>
                        {isAllSelected('projects') && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                      </span>
                      <span className="checkbox-label">All</span>
                    </label>
                    {filterOptions?.projects.map(p => (
                      <label key={p.id} className="filter-checkbox-new" onClick={() => toggleTempFilter('projects', p.id)}>
                        <span className={`checkbox-box ${tempFilters.projects.has(p.id) ? 'checked' : ''}`}>
                          {tempFilters.projects.has(p.id) && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                        </span>
                        <span className="checkbox-label">{p.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="filter-column-divider" />
                <div className="filter-column">
                  <div className="filter-column-label">TASK</div>
                  <div className="filter-column-options">
                    <label className="filter-checkbox-new" onClick={() => toggleAllFilter('statuses')}>
                      <span className={`checkbox-box ${isAllSelected('statuses') ? 'checked' : ''}`}>
                        {isAllSelected('statuses') && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                      </span>
                      <span className="checkbox-label">All</span>
                    </label>
                    {filterOptions?.statuses.map(s => (
                      <label key={s} className="filter-checkbox-new" onClick={() => toggleTempFilter('statuses', s)}>
                        <span className={`checkbox-box ${tempFilters.statuses.has(s) ? 'checked' : ''}`}>
                          {tempFilters.statuses.has(s) && <img src={`${BASE}/icons/material.svg`} alt="" style={{ width: 12, height: 12 }} />}
                        </span>
                        <span className="checkbox-label">{s}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="filter-panel-new-divider" />
            <div className="filter-panel-new-footer">
              <button className="filter-clear-btn-new" onClick={clearFilters}>Clear All</button>
              <button className="filter-apply-btn-new" onClick={applyFilters}>
                Apply{filterCount > 0 ? `(${filterCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}