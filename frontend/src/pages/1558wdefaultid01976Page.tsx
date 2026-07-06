import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, mark_task_complete } from '../api-client';
import type { WorklistResponse, WorklistFilterOptionsResponse, WorklistListParams, TaskStatus } from '../types';

interface ExpandedState {
  clients: Record<string, boolean>;
  projects: Record<string, boolean>;
}

const WorklistPage: React.FC = () => {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<WorklistFilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<WorklistListParams>({ page: 1, page_size: 10 });
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [pendingFilters, setPendingFilters] = useState<{ client_id: string[]; project_id: string[]; status: string[] }>({ client_id: [], project_id: [], status: [] });
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [expanded, setExpanded] = useState<ExpandedState>({ clients: {}, projects: {} });

  const loadData = useCallback(async (params: WorklistListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientExp: Record<string, boolean> = {};
      const projectExp: Record<string, boolean> = {};
      data.clients.forEach(c => {
        clientExp[c.id] = true;
        c.projects.forEach(p => {
          projectExp[p.id] = true;
        });
      });
      setExpanded({ clients: clientExp, projects: projectExp });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_worklist_filters();
      setFilterOptions(data);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadData(filters);
    loadFilters();
  }, [loadData, loadFilters, filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleMarkComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      await mark_task_complete(taskId);
      setToast('Task marked as completed');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }));
  };

  const openFilterDropdown = () => {
    setPendingFilters({
      client_id: filters.client_id || [],
      project_id: filters.project_id || [],
      status: filters.status || []
    });
    setFilterDropdownOpen(true);
  };

  const applyFilters = () => {
    setFilters(prev => ({
      ...prev,
      client_id: pendingFilters.client_id.length > 0 ? pendingFilters.client_id : undefined,
      project_id: pendingFilters.project_id.length > 0 ? pendingFilters.project_id : undefined,
      status: pendingFilters.status.length > 0 ? pendingFilters.status : undefined,
      page: 1
    }));
    setFilterDropdownOpen(false);
  };

  const clearFilters = () => {
    setPendingFilters({ client_id: [], project_id: [], status: [] });
  };

  const togglePendingFilter = (type: 'client_id' | 'project_id' | 'status', value: string) => {
    setPendingFilters(prev => {
      const arr = prev[type];
      if (arr.includes(value)) {
        return { ...prev, [type]: arr.filter(v => v !== value) };
      } else {
        return { ...prev, [type]: [...arr, value] };
      }
    });
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'Review';
      case 'completed': return 'Completed';
      case 'input_required': return 'Input Required';
      case 'approval': return 'Approval';
      default: return status;
    }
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

  const filterCount = (pendingFilters.client_id.length + pendingFilters.project_id.length + pendingFilters.status.length);
  const isAllClientsSelected = filterOptions ? pendingFilters.client_id.length === 0 : false;
  const isAllProjectsSelected = filterOptions ? pendingFilters.project_id.length === 0 : false;
  const isAllStatusesSelected = filterOptions ? pendingFilters.status.length === 0 : false;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="filter-dropdown-wrapper">
          <button className="filter-btn" onClick={openFilterDropdown} style={{ borderColor: 'var(--color-success)' }}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
          </button>
          {filterDropdownOpen && (
            <>
              <div className="filter-dropdown-overlay" onClick={() => setFilterDropdownOpen(false)}></div>
              <div className="filter-dropdown">
                <div className="filter-dropdown-header">
                  <span className="filter-dropdown-title">Filters</span>
                </div>
                <div className="filter-dropdown-body">
                  {filterOptions && (
                    <>
                      <div className="filter-column client">
                        <div className="filter-column-label">CLIENT</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => {
                            if (isAllClientsSelected) {
                              setPendingFilters(prev => ({ ...prev, client_id: filterOptions.clients.map(c => c.id) }));
                            } else {
                              setPendingFilters(prev => ({ ...prev, client_id: [] }));
                            }
                          }}>
                            <div className="filter-checkbox">
                              <div className={`filter-checkbox-inner${isAllClientsSelected ? ' checked' : ''}`}>
                                {isAllClientsSelected && (
                                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                    <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </div>
                            </div>
                            <span className="filter-option-label">All</span>
                          </div>
                          {filterOptions.clients.map(c => (
                            <div className="filter-option-item" key={c.id} onClick={() => togglePendingFilter('client_id', c.id)}>
                              <div className="filter-checkbox">
                                <div className={`filter-checkbox-inner${pendingFilters.client_id.includes(c.id) ? ' checked' : ''}`}>
                                  {pendingFilters.client_id.includes(c.id) && (
                                    <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                      <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </div>
                              </div>
                              <span className="filter-option-label">{c.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="filter-column project">
                        <div className="filter-column-label">PROJECT</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => {
                            if (isAllProjectsSelected) {
                              setPendingFilters(prev => ({ ...prev, project_id: filterOptions.projects.map(p => p.id) }));
                            } else {
                              setPendingFilters(prev => ({ ...prev, project_id: [] }));
                            }
                          }}>
                            <div className="filter-checkbox">
                              <div className={`filter-checkbox-inner${isAllProjectsSelected ? ' checked' : ''}`}>
                                {isAllProjectsSelected && (
                                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                    <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </div>
                            </div>
                            <span className="filter-option-label">All</span>
                          </div>
                          {filterOptions.projects.map(p => (
                            <div className="filter-option-item" key={p.id} onClick={() => togglePendingFilter('project_id', p.id)}>
                              <div className="filter-checkbox">
                                <div className={`filter-checkbox-inner${pendingFilters.project_id.includes(p.id) ? ' checked' : ''}`}>
                                  {pendingFilters.project_id.includes(p.id) && (
                                    <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                      <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </div>
                              </div>
                              <span className="filter-option-label">{p.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="filter-column task">
                        <div className="filter-column-label">TASK</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => {
                            if (isAllStatusesSelected) {
                              setPendingFilters(prev => ({ ...prev, status: [...filterOptions.statuses] }));
                            } else {
                              setPendingFilters(prev => ({ ...prev, status: [] }));
                            }
                          }}>
                            <div className="filter-checkbox">
                              <div className={`filter-checkbox-inner${isAllStatusesSelected ? ' checked' : ''}`}>
                                {isAllStatusesSelected && (
                                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                    <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </div>
                            </div>
                            <span className="filter-option-label">All</span>
                          </div>
                          {filterOptions.statuses.map(s => (
                            <div className="filter-option-item" key={s} onClick={() => togglePendingFilter('status', s)}>
                              <div className="filter-checkbox">
                                <div className={`filter-checkbox-inner${pendingFilters.status.includes(s) ? ' checked' : ''}`}>
                                  {pendingFilters.status.includes(s) && (
                                    <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                                      <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </div>
                              </div>
                              <span className="filter-option-label">{getStatusLabel(s)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="filter-dropdown-footer">
                  <button className="filter-clear-btn" onClick={clearFilters}>Clear All</button>
                  <button className="filter-apply-btn" onClick={applyFilters}>Apply{filterCount > 0 ? ` (${filterCount})` : ''}</button>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className={`view-toggle-btn${viewMode === 'list' ? ' active' : ''}`} onClick={() => setViewMode('list')}>
            <img src={`${BASE}/icons/svg-1.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider"></div>
          <button className={`view-toggle-btn${viewMode === 'grid' ? ' active' : ''}`} onClick={() => setViewMode('grid')}>
            <img src={`${BASE}/icons/svg-2.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && worklist && worklist.clients.length === 0 && (
        <div className="empty-state">No tasks found.</div>
      )}
      {!loading && !error && worklist && worklist.clients.length > 0 && (
        <>
          <div className="worklist-tree">
            {worklist.clients.map(client => (
              <div key={client.id} className="tree-client">
                <div className="tree-client-header" onClick={() => toggleClient(client.id)}>
                  <img src={`${BASE}/icons/svg-3.svg`} alt="" className={`tree-chevron${expanded.clients[client.id] ? ' expanded' : ''}`} />
                  <span className="tree-client-name">{client.client_name}</span>
                  <span className="tree-client-meta">{client.project_count} projects · {client.total_task_count} tasks</span>
                </div>
                {expanded.clients[client.id] && client.projects.map(project => (
                  <div key={project.id} className="tree-project">
                    <div className="tree-project-header" onClick={() => toggleProject(project.id)}>
                      <img src={`${BASE}/icons/svg-4.svg`} alt="" className={`tree-chevron-sm${expanded.projects[project.id] ? ' expanded' : ''}`} />
                      <span className="tree-project-name">{project.project_name}</span>
                      <span className="tree-project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {expanded.projects[project.id] && (
                      <>
                        <div className="tree-step-header">
                          <span className="tree-col-step">STEP</span>
                          <span className="tree-col-task">TASK</span>
                          <span className="tree-col-status">STATUS</span>
                        </div>
                        {project.steps.map(step => step.tasks.map(task => (
                          <div key={task.id} className="tree-task-row">
                            <span className="tree-task-step">{step.phase_name ? `${step.phase_name} / ${step.step_name}` : step.step_name}</span>
                            <span className="tree-task-type">
                              <span className={`status-dot ${task.status}`}></span>
                              <span className="status-text">{getStatusLabel(task.status)}</span>
                            </span>
                            <span className="tree-task-action">
                              {task.status === 'completed' ? (
                                <span className="completed-badge">
                                  <img src={`${BASE}/icons/svg-completed-check.svg`} alt="" style={{ width: 13, height: 13 }} />
                                  Completed
                                </span>
                              ) : (
                                <button
                                  className="mark-complete-btn"
                                  onClick={() => handleMarkComplete(task.id)}
                                  disabled={completing === task.id}
                                >
                                  {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                                </button>
                              )}
                            </span>
                          </div>
                        )))}
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="pagination-footer-tree">
            <div className="pagination-left">
              <span className="pagination-info">{worklist.total_tasks} tasks across {worklist.total_clients} clients</span>
              <div className="pagination-select-wrapper">
                <span className="pagination-label">Clients per page</span>
                <div className="pagination-select">
                  <select value={filters.page_size || 10} onChange={handlePageSizeChange}>
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="" className="pagination-select-icon" />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;