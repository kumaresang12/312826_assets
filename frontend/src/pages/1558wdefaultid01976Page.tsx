import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, mark_task_complete } from '../api-client';
import type { WorklistResponse, WorklistFilterOptionsResponse, WorklistListParams, TaskStatus } from '../types';

interface FlattenedTask {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  stepId: string;
  stepName: string;
  phaseName: string | null;
  taskName: string;
  status: TaskStatus;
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

  const loadData = useCallback(async (params: WorklistListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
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

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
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

  const toggleAllFilter = (type: 'client_id' | 'project_id' | 'status', allValues: string[]) => {
    setPendingFilters(prev => {
      const isAllSelected = allValues.every(v => prev[type].includes(v));
      if (isAllSelected) {
        return { ...prev, [type]: [] };
      } else {
        return { ...prev, [type]: [...allValues] };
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

  const flattenTasks = (data: WorklistResponse): FlattenedTask[] => {
    const tasks: FlattenedTask[] = [];
    data.clients.forEach(client => {
      client.projects.forEach(project => {
        project.steps.forEach(step => {
          step.tasks.forEach(task => {
            tasks.push({
              id: task.id,
              clientId: client.id,
              clientName: client.client_name,
              projectId: project.id,
              projectName: project.project_name,
              stepId: step.id,
              stepName: step.step_name,
              phaseName: step.phase_name || null,
              taskName: task.task_name,
              status: task.status
            });
          });
        });
      });
    });
    return tasks;
  };

  const filterCount = (pendingFilters.client_id.length + pendingFilters.project_id.length + pendingFilters.status.length);
  const flattenedTasks = worklist ? flattenTasks(worklist) : [];

  const isAllClientsSelected = filterOptions ? filterOptions.clients.every(c => pendingFilters.client_id.includes(c.id)) || pendingFilters.client_id.length === 0 : false;
  const isAllProjectsSelected = filterOptions ? filterOptions.projects.every(p => pendingFilters.project_id.includes(p.id)) || pendingFilters.project_id.length === 0 : false;
  const isAllStatusesSelected = filterOptions ? filterOptions.statuses.every(s => pendingFilters.status.includes(s)) || pendingFilters.status.length === 0 : false;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <div className="filter-dropdown-wrapper">
          <button className="filter-btn" onClick={openFilterDropdown}>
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
                        <div className="filter-column-label">Client</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => toggleAllFilter('client_id', filterOptions.clients.map(c => c.id))}>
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
                        <div className="filter-column-label">Project</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => toggleAllFilter('project_id', filterOptions.projects.map(p => p.id))}>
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
                        <div className="filter-column-label">Task</div>
                        <div className="filter-options-list">
                          <div className="filter-option-item" onClick={() => toggleAllFilter('status', filterOptions.statuses)}>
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
                  <button className="filter-apply-btn" onClick={applyFilters}>Apply{filterCount > 0 ? `(${filterCount})` : ''}</button>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="view-toggle">
          <button className="view-toggle-btn active" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-59.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider"></div>
          <button className="view-toggle-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-590.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-spinner">Loading...</div>}
      {error && <div className="error-message">{error}</div>}
      {!loading && !error && worklist && (
        <>
          <div className="worklist-table">
            <div className="worklist-table-header">
              <div className="worklist-table-header-col client">
                <span>Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" />
              </div>
              <div className="worklist-table-header-col project">
                <span>Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" />
              </div>
              <div className="worklist-table-header-col step">
                <span>Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" />
              </div>
              <div className="worklist-table-header-col task">
                <span>Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="" />
              </div>
              <div className="worklist-table-header-col status">
                <span>Status</span>
              </div>
              <div className="worklist-table-header-col action"></div>
            </div>
            {flattenedTasks.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              flattenedTasks.map(task => (
                <div className="worklist-table-row" key={task.id}>
                  <div className="worklist-table-cell client">{task.clientName}</div>
                  <div className="worklist-table-cell project">{task.projectName}</div>
                  <div className="worklist-table-cell step">{task.phaseName ? `${task.phaseName} / ${task.stepName}` : task.stepName}</div>
                  <div className="worklist-table-cell task">
                    <span className={`status-dot ${task.status}`}></span>
                    <span className="status-text">{getStatusLabel(task.status)}</span>
                  </div>
                  <div className="worklist-table-cell status">
                    {task.status === 'completed' ? (
                      <span className="completed-badge">
                        Completed
                        <img src={`${BASE}/icons/svg-66.svg`} alt="" />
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
                  </div>
                  <div className="worklist-table-cell action"></div>
                </div>
              ))
            )}
          </div>
          <div className="pagination-footer">
            <div className="pagination-left">
              <span className="pagination-info">Showing 1–{Math.min(filters.page_size || 10, worklist.total_tasks)} of {worklist.total_tasks} results</span>
              <div className="pagination-select-wrapper">
                <span className="pagination-label">Results per page</span>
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
            <div className="pagination-right">
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) <= 1}
                onClick={() => handlePageChange((filters.page || 1) - 1)}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Previous" />
              </button>
              {Array.from({ length: Math.min(worklist.pagination.total_pages, 2) }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  className={`pagination-btn${(filters.page || 1) === page ? ' active' : ''}`}
                  onClick={() => handlePageChange(page)}
                >
                  <span className="pagination-btn-text">{page}</span>
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) >= worklist.pagination.total_pages}
                onClick={() => handlePageChange((filters.page || 1) + 1)}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" />
              </button>
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;