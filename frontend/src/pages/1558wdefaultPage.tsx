import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist, get_filter_options, update_task_status } from '../api-client';
import type { WorklistResponse, FilterOptions, TaskRow, TaskStatus, WorklistParams } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function WorklistHierarchicalPage() {
  const navigate = useNavigate();
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [clientAllChecked, setClientAllChecked] = useState(true);
  const [projectAllChecked, setProjectAllChecked] = useState(true);
  const [taskAllChecked, setTaskAllChecked] = useState(true);

  const loadData = useCallback(async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const [worklistData, filters] = await Promise.all([
        get_worklist({ view: 'flat', page_size: pageSize, page, ...params }),
        get_filter_options()
      ]);
      setWorklist(worklistData);
      setFilterOptions(filters);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadData({ search: value, client_id: selectedClients, project_id: selectedProjects, status: selectedStatuses });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleClientFilter = (clientId: string) => {
    setClientAllChecked(false);
    setSelectedClients(prev => prev.includes(clientId) ? prev.filter(id => id !== clientId) : [...prev, clientId]);
  };

  const handleProjectFilter = (projectId: string) => {
    setProjectAllChecked(false);
    setSelectedProjects(prev => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
  };

  const handleStatusFilter = (status: TaskStatus) => {
    setTaskAllChecked(false);
    setSelectedStatuses(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]);
  };

  const handleClientAllToggle = () => {
    setClientAllChecked(true);
    setSelectedClients([]);
  };

  const handleProjectAllToggle = () => {
    setProjectAllChecked(true);
    setSelectedProjects([]);
  };

  const handleTaskAllToggle = () => {
    setTaskAllChecked(true);
    setSelectedStatuses([]);
  };

  const clearFilters = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedStatuses([]);
    setClientAllChecked(true);
    setProjectAllChecked(true);
    setTaskAllChecked(true);
  };

  const applyFilters = () => {
    setFilterOpen(false);
    setPage(1);
    loadData({ search, client_id: selectedClients, project_id: selectedProjects, status: selectedStatuses });
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'Completed' });
      loadData({ search, client_id: selectedClients, project_id: selectedProjects, status: selectedStatuses });
    } catch (e) {
      console.error('Failed to update task:', e);
    } finally {
      setUpdatingTask(null);
    }
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'Review': return 'review';
      case 'Approval': return 'approval';
      case 'Completed': return 'completed';
      case 'Input Required': return 'input-required';
      default: return '';
    }
  };

  const filterCount = selectedClients.length + selectedProjects.length + selectedStatuses.length;
  const totalItems = worklist?.pagination?.total_items || 0;
  const totalPages = worklist?.pagination?.total_pages || 1;
  const startItem = totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const endItem = Math.min(page * pageSize, totalItems);

  const flatItems: TaskRow[] = worklist?.flat_items || [];

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="search-filter-bar">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={search}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
          <button className="filter-btn" onClick={() => setFilterOpen(true)} type="button">
            <img src={`${BASE}/icons/svg-59.svg`} alt="filter" style={{ width: 18, height: 18 }} />
          </button>
          <div className="view-toggle">
            <button className="view-toggle-btn active" type="button">
              <img src={`${BASE}/icons/svg-59.svg`} alt="list view" />
            </button>
            <div className="view-toggle-divider" />
            <button className="view-toggle-btn" onClick={() => navigate('/worklist/flat')} type="button">
              <img src={`${BASE}/icons/svg-60.svg`} alt="grid view" />
            </button>
          </div>
        </div>
        {loading && <div className="loading-container">Loading...</div>}
        {error && <div className="error-message">{error}</div>}
        {!loading && !error && worklist && (
          <>
            <div className="flat-worklist-container">
              <div className="flat-table-header">
                <div className="flat-header-cell client">
                  <span>Client</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-header-cell project">
                  <span>Project</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-header-cell step">
                  <span>Step</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-header-cell task">
                  <span>Task</span>
                  <img src={`${BASE}/icons/svg-61.svg`} alt="sort" style={{ width: 12, height: 12 }} />
                </div>
                <div className="flat-header-cell status">
                  <span>Status</span>
                </div>
                <div className="flat-header-cell actions" />
              </div>
              {flatItems.length > 0 ? (
                flatItems.map(task => (
                  <div key={task.task_id} className="flat-table-row">
                    <div className="flat-cell client">
                      <span className="client-name-text">{task.client_name}</span>
                    </div>
                    <div className="flat-cell project">
                      <span className="project-name-text">{task.project_name}</span>
                    </div>
                    <div className="flat-cell step">
                      <span className="step-name-text">{task.step_display || `${task.phase_name} / ${task.step_name}`}</span>
                    </div>
                    <div className="flat-cell task">
                      <span className={`status-dot ${getStatusClass(task.status)}`} />
                      <span className="task-status-text">{task.status}</span>
                    </div>
                    <div className="flat-cell status">
                      {task.status === 'Completed' ? (
                        <span className="completed-badge-flat">
                          <span>Completed</span>
                          <img src={`${BASE}/icons/svg-66.svg`} alt="check" style={{ width: 13, height: 13 }} />
                        </span>
                      ) : (
                        <button
                          className="mark-completed-btn-flat"
                          onClick={() => handleMarkCompleted(task.task_id)}
                          disabled={updatingTask === task.task_id}
                          type="button"
                        >
                          {updatingTask === task.task_id ? 'Updating...' : 'Mark as Completed'}
                        </button>
                      )}
                    </div>
                    <div className="flat-cell actions" />
                  </div>
                ))
              ) : (
                <div className="empty-state">No tasks found.</div>
              )}
            </div>
            <div className="flat-worklist-footer">
              <div className="footer-left">
                <span className="results-text">Showing {startItem}–{endItem} of {totalItems} results</span>
                <div className="page-size-container">
                  <span className="page-size-label">Results per page</span>
                  <select
                    className="page-size-select"
                    value={pageSize}
                    onChange={e => handlePageSizeChange(Number(e.target.value))}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn prev"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  type="button"
                >
                  <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: 16, height: 16 }} />
                </button>
                {Array.from({ length: Math.min(totalPages, 2) }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    className={`pagination-btn page${page === p ? ' active' : ''}`}
                    onClick={() => handlePageChange(p)}
                    type="button"
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="pagination-btn next"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  type="button"
                >
                  <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: 16, height: 16 }} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {filterOpen && (
        <>
          <div className="filter-panel-overlay" onClick={() => setFilterOpen(false)} />
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-divider-top" />
            <div className="filter-panel-content">
              <div className="filter-column filter-column-client">
                <span className="filter-column-label">CLIENT</span>
                <div className="filter-options-list">
                  <div className="filter-checkbox-item" onClick={handleClientAllToggle}>
                    <div className={`checkbox-box${clientAllChecked ? ' checked' : ''}`}>
                      {clientAllChecked && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span>All</span>
                  </div>
                  {filterOptions?.clients.map(client => (
                    <div key={client.id} className="filter-checkbox-item" onClick={() => handleClientFilter(client.id)}>
                      <div className={`checkbox-box${selectedClients.includes(client.id) ? ' checked' : ''}`}>
                        {selectedClients.includes(client.id) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                      </div>
                      <span>{client.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column filter-column-project">
                <span className="filter-column-label">PROJECT</span>
                <div className="filter-options-list">
                  <div className="filter-checkbox-item" onClick={handleProjectAllToggle}>
                    <div className={`checkbox-box${projectAllChecked ? ' checked' : ''}`}>
                      {projectAllChecked && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span>All</span>
                  </div>
                  {filterOptions?.projects.map(project => (
                    <div key={project.id} className="filter-checkbox-item" onClick={() => handleProjectFilter(project.id)}>
                      <div className={`checkbox-box${selectedProjects.includes(project.id) ? ' checked' : ''}`}>
                        {selectedProjects.includes(project.id) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                      </div>
                      <span>{project.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column filter-column-task">
                <span className="filter-column-label">TASK</span>
                <div className="filter-options-list">
                  <div className="filter-checkbox-item" onClick={handleTaskAllToggle}>
                    <div className={`checkbox-box${taskAllChecked ? ' checked' : ''}`}>
                      {taskAllChecked && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                    </div>
                    <span>All</span>
                  </div>
                  {STATUS_OPTIONS.map(status => (
                    <div key={status} className="filter-checkbox-item" onClick={() => handleStatusFilter(status)}>
                      <div className={`checkbox-box${selectedStatuses.includes(status) ? ' checked' : ''}`}>
                        {selectedStatuses.includes(status) && <img src={`${BASE}/icons/material.svg`} alt="check" style={{ width: 12, height: 12 }} />}
                      </div>
                      <span>{status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-divider-bottom" />
            <div className="filter-panel-footer">
              <button className="filter-clear-btn-panel" onClick={clearFilters} type="button">Clear All</button>
              <button className="filter-apply-btn-panel" onClick={applyFilters} type="button">
                Apply{filterCount > 0 ? `(${filterCount})` : ''}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}