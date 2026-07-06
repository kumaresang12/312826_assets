import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BASE, get_worklist, get_worklist_filters, mark_task_complete } from '../api-client';
import type { WorklistResponse, WorklistFilterOptionsResponse, WorklistParams, Status } from '../types';

interface FlatTask {
  id: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  stepId: string;
  stepName: string;
  phaseName: string | null;
  taskName: string;
  status: Status;
}

const statusLabels: Record<Status, string> = {
  review: 'Review',
  completed: 'Completed',
  input_required: 'Input Required',
  approval: 'Approval',
};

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
  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const [filterPopupPos, setFilterPopupPos] = useState({ top: 0, left: 0 });

  const loadWorklist = useCallback(async (params: WorklistParams) => {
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

  const filterCount = tempSelectedClients.length + tempSelectedProjects.length + tempSelectedStatuses.length;
  const allClientsSelected = filters ? tempSelectedClients.length === filters.clients.length : false;
  const allProjectsSelected = filters ? tempSelectedProjects.length === filters.projects.length : false;
  const allStatusesSelected = filters ? tempSelectedStatuses.length === filters.statuses.length : false;

  const flatTasks: FlatTask[] = [];
  if (worklist) {
    worklist.clients.forEach(client => {
      client.projects.forEach(project => {
        project.steps.forEach(step => {
          step.tasks.forEach(task => {
            flatTasks.push({
              id: task.id,
              clientId: client.id,
              clientName: client.client_name,
              projectId: project.id,
              projectName: project.project_name,
              stepId: step.id,
              stepName: step.step_name,
              phaseName: step.phase_name || null,
              taskName: task.task_name,
              status: task.status,
            });
          });
        });
      });
    });
  }

  const totalItems = worklist?.pagination.total_items || 0;
  const totalPages = worklist?.pagination.total_pages || 1;
  const currentPage = worklist?.pagination.page || 1;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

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
        <button className="filter-btn" ref={filterBtnRef} onClick={openFilterPopup}>
          <img src={`${BASE}/icons/svg-59.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-60.svg`} alt="grid view" />
          </button>
        </div>
      </div>
      {loading && <div className="loading-state">Loading...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && worklist && (
        <>
          <div className="worklist-table">
            <div className="worklist-table-header">
              <div className="worklist-table-header-col client-col">
                <span>Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" />
              </div>
              <div className="worklist-table-header-col project-col">
                <span>Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" />
              </div>
              <div className="worklist-table-header-col step-col">
                <span>Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" />
              </div>
              <div className="worklist-table-header-col task-col">
                <span>Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="sort" />
              </div>
              <div className="worklist-table-header-col status-col">
                <span>Status</span>
              </div>
              <div className="worklist-table-header-col action-col" />
            </div>
            {flatTasks.length === 0 ? (
              <div className="empty-state">No tasks found.</div>
            ) : (
              flatTasks.map(task => {
                const isCompleting = completingTask === task.id;
                const isCompleted = task.status === 'completed';
                const displayStep = task.phaseName ? `${task.phaseName} / ${task.stepName}` : task.stepName;
                return (
                  <div className="worklist-row" key={task.id}>
                    <div className="worklist-col client-col">
                      <span className="worklist-client-name">{task.clientName}</span>
                    </div>
                    <div className="worklist-col project-col">
                      <span className="worklist-project-name">{task.projectName}</span>
                    </div>
                    <div className="worklist-col step-col">
                      <span className="worklist-step-name">{displayStep}</span>
                    </div>
                    <div className="worklist-col task-col">
                      <span className={`status-dot ${task.status}`} />
                      <span className="status-text">{statusLabels[task.status]}</span>
                    </div>
                    <div className="worklist-col status-col" />
                    <div className="worklist-col action-col">
                      {isCompleted ? (
                        <span className="completed-badge">
                          Completed
                          <img src={`${BASE}/icons/svg-66.svg`} alt="check" />
                        </span>
                      ) : (
                        <button
                          className="mark-complete-btn"
                          onClick={() => handleMarkComplete(task.id)}
                          disabled={isCompleting}
                        >
                          {isCompleting ? 'Completing...' : 'Mark as Completed'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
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
            <div className="pagination-pages">
              <button
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="prev" />
              </button>
              {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`pagination-btn ${currentPage === p ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  <span className="pagination-btn-text">{p}</span>
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="next" />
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
            {filters && (
              <div className="filter-popup-body">
                <div className="filter-column client-col">
                  <div className="filter-column-label">Client</div>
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
                <div className="filter-column project-col">
                  <div className="filter-column-label">Project</div>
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
                <div className="filter-column task-col">
                  <div className="filter-column-label">Task</div>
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