import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BASE, get_worklist, get_worklist_filters, mark_task_complete } from '../api-client';
import type { WorklistResponse, WorklistFilterOptionsResponse, WorklistParams, Status, WorklistClientResponse, WorklistProjectResponse } from '../types';

const statusLabels: Record<Status, string> = {
  review: 'Review',
  completed: 'Completed',
  input_required: 'Input Required',
  approval: 'Approval',
};

interface FlatTaskRow {
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  stepId: string;
  stepName: string;
  phaseName: string | null;
  taskId: string;
  taskName: string;
  status: Status;
}

export default function WorklistPage() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filters, setFilters] = useState<WorklistFilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [tempSelectedClients, setTempSelectedClients] = useState<string[]>([]);
  const [tempSelectedProjects, setTempSelectedProjects] = useState<string[]>([]);
  const [tempSelectedStatuses, setTempSelectedStatuses] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'hierarchy'>('list');
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const [filterPopupPos, setFilterPopupPos] = useState({ top: 0, left: 0 });

  const loadWorklist = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const allClientIds = new Set(data.clients.map(c => c.id));
      const allProjectIds = new Set<string>();
      data.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_worklist_filters();
      setFilters(data);
    } catch {
      // Ignore filter load errors
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    const params: WorklistParams = {
      page,
      page_size: pageSize,
    };
    if (search) params.search = search;
    if (selectedClients.length > 0) params.client_id = selectedClients;
    if (selectedProjects.length > 0) params.project_id = selectedProjects;
    if (selectedStatuses.length > 0) params.status = selectedStatuses;
    loadWorklist(params);
  }, [loadWorklist, page, pageSize, selectedClients, selectedProjects, selectedStatuses, search]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await mark_task_complete(taskId);
      const params: WorklistParams = { page, page_size: pageSize };
      if (search) params.search = search;
      if (selectedClients.length > 0) params.client_id = selectedClients;
      if (selectedProjects.length > 0) params.project_id = selectedProjects;
      if (selectedStatuses.length > 0) params.status = selectedStatuses;
      await loadWorklist(params);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };

  const openFilterPopup = () => {
    if (filterBtnRef.current) {
      const rect = filterBtnRef.current.getBoundingClientRect();
      setFilterPopupPos({
        top: rect.bottom + 8,
        left: rect.left - 602,
      });
    }
    setTempSelectedClients([...selectedClients]);
    setTempSelectedProjects([...selectedProjects]);
    setTempSelectedStatuses([...selectedStatuses]);
    setIsFilterOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedClients(tempSelectedClients);
    setSelectedProjects(tempSelectedProjects);
    setSelectedStatuses(tempSelectedStatuses);
    setPage(1);
    setIsFilterOpen(false);
  };

  const handleClearFilters = () => {
    setTempSelectedClients([]);
    setTempSelectedProjects([]);
    setTempSelectedStatuses([]);
  };

  const toggleTempClientFilter = (id: string) => {
    setTempSelectedClients(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleTempProjectFilter = (id: string) => {
    setTempSelectedProjects(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleTempStatusFilter = (status: string) => {
    setTempSelectedStatuses(prev => prev.includes(status) ? prev.filter(x => x !== status) : [...prev, status]);
  };

  const toggleAllClients = () => {
    if (filters) {
      if (tempSelectedClients.length === filters.clients.length) {
        setTempSelectedClients([]);
      } else {
        setTempSelectedClients(filters.clients.map(c => c.id));
      }
    }
  };

  const toggleAllProjects = () => {
    if (filters) {
      if (tempSelectedProjects.length === filters.projects.length) {
        setTempSelectedProjects([]);
      } else {
        setTempSelectedProjects(filters.projects.map(p => p.id));
      }
    }
  };

  const toggleAllStatuses = () => {
    if (filters) {
      if (tempSelectedStatuses.length === filters.statuses.length) {
        setTempSelectedStatuses([]);
      } else {
        setTempSelectedStatuses([...filters.statuses]);
      }
    }
  };

  const toggleClientExpand = (clientId: string) => {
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

  const toggleProjectExpand = (projectId: string) => {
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

  const filterCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedStatuses.length;
  const allClientsSelected = filters ? tempSelectedClients.length === filters.clients.length : false;
  const allProjectsSelected = filters ? tempSelectedProjects.length === filters.projects.length : false;
  const allStatusesSelected = filters ? tempSelectedStatuses.length === filters.statuses.length : false;

  const renderCheckbox = (checked: boolean, onClick: () => void) => (
    <div className="filter-checkbox" onClick={onClick}>
      <div className={`filter-checkbox-inner ${checked ? 'checked' : ''}`}>
        {checked && (
          <svg viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6L5 8.5L9.5 3.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
    </div>
  );

  const getFlatTaskRows = (): FlatTaskRow[] => {
    if (!worklist) return [];
    const rows: FlatTaskRow[] = [];
    worklist.clients.forEach((client: WorklistClientResponse) => {
      client.projects.forEach((project: WorklistProjectResponse) => {
        project.steps.forEach(step => {
          step.tasks.forEach(task => {
            rows.push({
              clientId: client.id,
              clientName: client.client_name,
              projectId: project.id,
              projectName: project.project_name,
              stepId: step.id,
              stepName: step.step_name,
              phaseName: step.phase_name || null,
              taskId: task.id,
              taskName: task.task_name,
              status: task.status,
            });
          });
        });
      });
    });
    return rows;
  };

  const renderListView = () => {
    const rows = getFlatTaskRows();
    const startIdx = (page - 1) * pageSize;
    const paginatedRows = rows.slice(startIdx, startIdx + pageSize);
    return (
      <div className="worklist-table-list">
        <div className="table-header-row">
          <div className="table-header-cell client-cell">
            <span>Client</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell project-cell">
            <span>Project</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell step-cell">
            <span>Step</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell task-cell">
            <span>Task</span>
            <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
          </div>
          <div className="table-header-cell status-cell">
            <span>Status</span>
          </div>
          <div className="table-header-cell action-cell"></div>
        </div>
        {paginatedRows.map(row => {
          const isCompleting = completingTask === row.taskId;
          const isCompleted = row.status === 'completed';
          const displayStep = row.phaseName ? `${row.phaseName} / ${row.stepName}` : row.stepName;
          return (
            <div className="table-data-row" key={row.taskId}>
              <div className="table-data-cell client-cell">
                <span className="cell-text-bold">{row.clientName}</span>
              </div>
              <div className="table-data-cell project-cell">
                <span className="cell-text-muted">{row.projectName}</span>
              </div>
              <div className="table-data-cell step-cell">
                <span className="cell-text-muted">{displayStep}</span>
              </div>
              <div className="table-data-cell task-cell">
                <span className={`status-dot ${row.status}`} />
                <span className="cell-text-normal">{statusLabels[row.status]}</span>
              </div>
              <div className="table-data-cell status-cell">
                {isCompleted ? (
                  <div className="completed-badge-inline">
                    <span>Completed</span>
                    <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 13, height: 13 }} />
                  </div>
                ) : (
                  <button
                    className="mark-complete-btn"
                    onClick={() => handleMarkComplete(row.taskId)}
                    disabled={isCompleting}
                  >
                    {isCompleting ? 'Completing...' : 'Mark as Completed'}
                  </button>
                )}
              </div>
              <div className="table-data-cell action-cell"></div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderHierarchyView = () => {
    if (!worklist) return null;
    return (
      <div className="worklist-hierarchy">
        {worklist.clients.map((client: WorklistClientResponse) => {
          const isClientExpanded = expandedClients.has(client.id);
          return (
            <div key={client.id} className="hierarchy-client">
              <div className="client-row" onClick={() => toggleClientExpand(client.id)}>
                <img
                  src={`${BASE}/icons/svg-77.svg`}
                  alt="expand"
                  className={`client-chevron ${!isClientExpanded ? 'collapsed' : ''}`}
                />
                <span className="client-name">{client.client_name}</span>
                <span className="client-meta">{client.project_count} projects · {client.total_task_count} tasks</span>
              </div>
              {isClientExpanded && client.projects.map((project: WorklistProjectResponse) => {
                const isProjectExpanded = expandedProjects.has(project.id);
                return (
                  <div key={project.id} className="hierarchy-project">
                    <div className="project-row" onClick={() => toggleProjectExpand(project.id)}>
                      <img
                        src={`${BASE}/icons/svg-77.svg`}
                        alt="expand"
                        className={`project-chevron ${!isProjectExpanded ? 'collapsed' : ''}`}
                      />
                      <span className="project-name">{project.project_name}</span>
                      <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                    </div>
                    {isProjectExpanded && (
                      <>
                        <div className="step-header">
                          <span className="step-header-col step-col">STEP</span>
                          <span className="step-header-col task-col">TASK</span>
                          <span className="step-header-col status-col">STATUS</span>
                          <span className="step-header-col action-col"></span>
                        </div>
                        {project.steps.map(step => (
                          step.tasks.map(task => {
                            const isCompleting = completingTask === task.id;
                            const isCompleted = task.status === 'completed';
                            const displayStep = step.phase_name ? `${step.phase_name} / ${step.step_name}` : step.step_name;
                            return (
                              <div className="task-row" key={task.id}>
                                <span className="task-step-name">{displayStep}</span>
                                <div className="task-status">
                                  <span className={`status-dot ${task.status}`} />
                                  <span className="status-text">{statusLabels[task.status]}</span>
                                </div>
                                <div className="task-action">
                                  {isCompleted ? (
                                    <span className="completed-badge">Completed</span>
                                  ) : (
                                    <button
                                      className="mark-complete-btn"
                                      onClick={(e) => { e.stopPropagation(); handleMarkComplete(task.id); }}
                                      disabled={isCompleting}
                                    >
                                      {isCompleting ? 'Completing...' : 'Mark as Completed'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  };

  const totalTasks = worklist?.total_tasks || 0;
  const pagination = worklist?.pagination;
  const totalPages = pagination?.total_pages || 1;
  const currentPage = pagination?.page || 1;
  const totalItems = pagination?.total_items || 0;
  const startItem = totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            onChange={handleSearchChange}
            value={searchInput}
          />
        </div>
        <button className="filter-btn" ref={filterBtnRef} onClick={openFilterPopup} style={{ borderColor: '#1B203C' }}>
          <img src={`${BASE}/icons/svg-59.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'hierarchy' ? 'active' : ''}`}
            onClick={() => setViewMode('hierarchy')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="hierarchy view" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-state">Loading...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && worklist && (
        <>
          <div className="worklist-table">
            {worklist.clients.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : viewMode === 'list' ? (
              renderListView()
            ) : (
              renderHierarchyView()
            )}
          </div>
          <div className="pagination-footer">
            <div className="pagination-left">
              <span className="pagination-info">
                Showing {startItem}–{endItem} of {totalItems} results
              </span>
              <div className="pagination-controls">
                <span className="pagination-label">Results per page</span>
                <div className="pagination-select">
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="pagination-select-arrow" />
                </div>
              </div>
            </div>
            <div className="pagination-right">
              <button
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`pagination-page-btn ${currentPage === p ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {isFilterOpen && (
        <>
          <div className="filter-popup-overlay" onClick={() => setIsFilterOpen(false)} />
          <div
            className="filter-popup"
            style={{ top: filterPopupPos.top, left: filterPopupPos.left, position: 'fixed' }}
          >
            <div className="filter-popup-header">
              <span className="filter-popup-title">Filters</span>
            </div>
            <div className="filter-popup-header-divider" />
            {filters && (
              <div className="filter-popup-body">
                <div className="filter-column client-col">
                  <div className="filter-column-label">CLIENT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      {renderCheckbox(allClientsSelected, toggleAllClients)}
                      <span className="filter-checkbox-label" onClick={toggleAllClients}>All</span>
                    </div>
                    {filters.clients.map(c => (
                      <div className="filter-checkbox-item" key={c.id}>
                        {renderCheckbox(tempSelectedClients.includes(c.id), () => toggleTempClientFilter(c.id))}
                        <span className="filter-checkbox-label" onClick={() => toggleTempClientFilter(c.id)}>{c.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column-divider" />
                <div className="filter-column project-col">
                  <div className="filter-column-label">PROJECT</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      {renderCheckbox(allProjectsSelected, toggleAllProjects)}
                      <span className="filter-checkbox-label" onClick={toggleAllProjects}>All</span>
                    </div>
                    {filters.projects.map(p => (
                      <div className="filter-checkbox-item" key={p.id}>
                        {renderCheckbox(tempSelectedProjects.includes(p.id), () => toggleTempProjectFilter(p.id))}
                        <span className="filter-checkbox-label" onClick={() => toggleTempProjectFilter(p.id)}>{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="filter-column-divider" />
                <div className="filter-column task-col">
                  <div className="filter-column-label">TASK</div>
                  <div className="filter-checkbox-list">
                    <div className="filter-checkbox-item">
                      {renderCheckbox(allStatusesSelected, toggleAllStatuses)}
                      <span className="filter-checkbox-label" onClick={toggleAllStatuses}>All</span>
                    </div>
                    {filters.statuses.map(s => (
                      <div className="filter-checkbox-item" key={s}>
                        {renderCheckbox(tempSelectedStatuses.includes(s), () => toggleTempStatusFilter(s))}
                        <span className="filter-checkbox-label" onClick={() => toggleTempStatusFilter(s)}>{statusLabels[s]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="filter-popup-footer-divider" />
            <div className="filter-popup-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{filterCount > 0 ? `(${filterCount})` : ''}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}