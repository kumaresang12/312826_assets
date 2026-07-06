import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, get_worklist_filters, update_task_status } from '../api-client';
import type { WorklistResponse, WorklistFiltersResponse, WorklistParams, TaskStatus } from '../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  review: 'Review',
  completed: 'Completed',
  input_required: 'Input Required',
  approval: 'Approval'
};

export default function WorklistPage() {
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [filters, setFilters] = useState<WorklistFiltersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<WorklistParams>({});
  const [pendingFilters, setPendingFilters] = useState<{
    client_id?: string[];
    project_id?: string[];
    status?: string[];
    allClients?: boolean;
    allProjects?: boolean;
    allStatuses?: boolean;
  }>({ allClients: true, allProjects: true, allStatuses: true });
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'hierarchical' | 'flat'>('flat');

  const loadData = useCallback(async (params: WorklistParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist({ ...params, page_size: pageSize, page: currentPage, view: viewMode });
      setWorklist(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pageSize, currentPage, viewMode]);

  const loadFilters = useCallback(async () => {
    try {
      const data = await get_worklist_filters();
      setFilters(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadData(selectedFilters);
    loadFilters();
  }, [loadData, loadFilters, selectedFilters]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSelectedFilters(prev => ({ ...prev, search: search || undefined }));
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTask(taskId);
    try {
      await update_task_status(taskId, { status: 'completed' });
      setToast({ message: 'Task marked as completed', type: 'success' });
      loadData(selectedFilters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };

  const handleFilterChange = (type: 'client_id' | 'project_id' | 'status', value: string, checked: boolean) => {
    setPendingFilters(prev => {
      const current = (prev[type] as string[]) || [];
      let updated: string[];
      if (checked) {
        updated = [...current, value];
      } else {
        updated = current.filter(v => v !== value);
      }
      const allKey = type === 'client_id' ? 'allClients' : type === 'project_id' ? 'allProjects' : 'allStatuses';
      const totalOptions = type === 'client_id' ? filters?.clients.length : type === 'project_id' ? filters?.projects.length : filters?.statuses.length;
      return { ...prev, [type]: updated, [allKey]: updated.length === 0 || updated.length === totalOptions };
    });
  };

  const handleAllChange = (type: 'client_id' | 'project_id' | 'status', checked: boolean) => {
    const allKey = type === 'client_id' ? 'allClients' : type === 'project_id' ? 'allProjects' : 'allStatuses';
    if (checked) {
      setPendingFilters(prev => ({ ...prev, [type]: [], [allKey]: true }));
    } else {
      setPendingFilters(prev => ({ ...prev, [allKey]: false }));
    }
  };

  const isFilterChecked = (type: 'client_id' | 'project_id' | 'status', value: string) => {
    const allKey = type === 'client_id' ? 'allClients' : type === 'project_id' ? 'allProjects' : 'allStatuses';
    if (pendingFilters[allKey]) return false;
    const current = (pendingFilters[type] as string[]) || [];
    return current.includes(value);
  };

  const isAllChecked = (type: 'client_id' | 'project_id' | 'status') => {
    const allKey = type === 'client_id' ? 'allClients' : type === 'project_id' ? 'allProjects' : 'allStatuses';
    return pendingFilters[allKey] === true;
  };

  const applyFilters = () => {
    const newFilters: WorklistParams = { ...selectedFilters };
    if (!pendingFilters.allClients && pendingFilters.client_id && pendingFilters.client_id.length > 0) {
      newFilters.client_id = pendingFilters.client_id;
    } else {
      delete newFilters.client_id;
    }
    if (!pendingFilters.allProjects && pendingFilters.project_id && pendingFilters.project_id.length > 0) {
      newFilters.project_id = pendingFilters.project_id;
    } else {
      delete newFilters.project_id;
    }
    if (!pendingFilters.allStatuses && pendingFilters.status && pendingFilters.status.length > 0) {
      newFilters.status = pendingFilters.status as TaskStatus[];
    } else {
      delete newFilters.status;
    }
    setSelectedFilters(newFilters);
    setCurrentPage(1);
    setShowFilterPanel(false);
  };

  const clearFilters = () => {
    setPendingFilters({ allClients: true, allProjects: true, allStatuses: true });
  };

  const getFilterCount = () => {
    let count = 0;
    if (!pendingFilters.allClients && pendingFilters.client_id) count += pendingFilters.client_id.length;
    if (!pendingFilters.allProjects && pendingFilters.project_id) count += pendingFilters.project_id.length;
    if (!pendingFilters.allStatuses && pendingFilters.status) count += pendingFilters.status.length;
    return count;
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openFilterPanel = () => {
    const newPending: typeof pendingFilters = {
      allClients: !selectedFilters.client_id || selectedFilters.client_id.length === 0,
      allProjects: !selectedFilters.project_id || selectedFilters.project_id.length === 0,
      allStatuses: !selectedFilters.status || selectedFilters.status.length === 0,
      client_id: selectedFilters.client_id || [],
      project_id: selectedFilters.project_id || [],
      status: selectedFilters.status || []
    };
    setPendingFilters(newPending);
    setShowFilterPanel(true);
  };

  const totalPages = worklist?.pagination.total_pages || 1;
  const totalItems = worklist?.pagination.total_items || 0;
  const startItem = totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const flatTasks = worklist?.flat_data || [];
  const hierarchicalData = worklist?.data || [];

  const getAllTasks = () => {
    if (viewMode === 'flat' && flatTasks.length > 0) {
      return flatTasks;
    }
    const tasks: Array<{
      id: string;
      client_name: string;
      project_name: string;
      step_name: string;
      status: TaskStatus;
      can_mark_completed?: boolean;
    }> = [];
    hierarchicalData.forEach(client => {
      client.projects.forEach(project => {
        project.steps.forEach(step => {
          step.tasks.forEach(task => {
            tasks.push({
              id: task.id,
              client_name: client.name,
              project_name: project.name,
              step_name: step.name,
              status: task.status,
              can_mark_completed: task.can_mark_completed
            });
          });
        });
      });
    });
    return tasks;
  };

  const allTasks = getAllTasks();

  return (
    <div className="worklist-page">
      <div className="worklist-header-section">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="worklist-search-icon" />
          <input
            type="text"
            className="worklist-search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="worklist-filter-btn" type="button" onClick={openFilterPanel} style={{ border: '1px solid var(--color-secondary)' }}>
          <div className="worklist-filter-btn-inner" />
        </button>
        <div className="worklist-view-toggle">
          <button
            className={`worklist-view-toggle-btn ${viewMode === 'hierarchical' ? 'active' : ''}`}
            type="button"
            onClick={() => setViewMode('hierarchical')}
          >
            <img src={`${BASE}/icons/svg-59.svg`} alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="worklist-view-toggle-divider" />
          <button
            className={`worklist-view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            type="button"
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-60.svg`} alt="Grid" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      ) : allTasks.length > 0 ? (
        <>
          <div className="worklist-flat-table-container">
            <div className="worklist-flat-table-header">
              <div className="worklist-flat-col client">
                <span>Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-flat-col project">
                <span>Project</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-flat-col step">
                <span>Step</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-flat-col task">
                <span>Task</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="worklist-flat-col status">Status</div>
              <div className="worklist-flat-col actions"></div>
            </div>
            {allTasks.map(task => (
              <div className="worklist-flat-row" key={task.id}>
                <div className="worklist-flat-cell client">{task.client_name}</div>
                <div className="worklist-flat-cell project">{task.project_name}</div>
                <div className="worklist-flat-cell step">{task.step_name}</div>
                <div className="worklist-flat-cell task">
                  <span className={`worklist-status-dot ${task.status}`} />
                  <span>{STATUS_LABELS[task.status]}</span>
                </div>
                <div className="worklist-flat-cell status">
                  {task.status === 'completed' ? (
                    <span className="worklist-completed-badge">
                      <span>Completed</span>
                      <img src={`${BASE}/icons/svg-66.svg`} alt="Check" style={{ width: 13, height: 13 }} />
                    </span>
                  ) : (
                    <button
                      className="worklist-mark-btn"
                      onClick={() => handleMarkCompleted(task.id)}
                      disabled={updatingTask === task.id || !task.can_mark_completed}
                    >
                      {updatingTask === task.id ? 'Updating...' : 'Mark as Completed'}
                    </button>
                  )}
                </div>
                <div className="worklist-flat-cell actions"></div>
              </div>
            ))}
          </div>
          <div className="worklist-pagination" style={{ justifyContent: 'space-between' }}>
            <div className="worklist-pagination-info">
              <span className="worklist-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="worklist-page-size">
                <span className="worklist-page-size-label">Results per page</span>
                <div className="worklist-page-size-select-wrapper">
                  <select
                    className="worklist-page-size-select"
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="worklist-page-size-icon" />
                </div>
              </div>
            </div>
            <div className="worklist-pagination-controls">
              <button
                className="worklist-pagination-btn prev"
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`worklist-pagination-btn ${currentPage === p ? 'active' : ''}`}
                  type="button"
                  onClick={() => setCurrentPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="worklist-pagination-btn next"
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No tasks found.</div>
      )}
      {showFilterPanel && (
        <>
          <div className="filter-modal-overlay" onClick={() => setShowFilterPanel(false)} />
          <div className="filter-modal">
            <div className="filter-modal-header">
              <span className="filter-modal-title">Filters</span>
            </div>
            <div className="filter-modal-divider" />
            <div className="filter-modal-body">
              <div className="filter-column" style={{ width: 168 }}>
                <div className="filter-column-label">CLIENT</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <div className={`filter-checkbox ${isAllChecked('client_id') ? 'checked' : ''}`}>
                      {isAllChecked('client_id') && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                    </div>
                    <input
                      type="checkbox"
                      checked={isAllChecked('client_id')}
                      onChange={(e) => handleAllChange('client_id', e.target.checked)}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.clients.map(c => (
                    <label className="filter-checkbox-option" key={c.id}>
                      <div className={`filter-checkbox ${isFilterChecked('client_id', c.id) ? 'checked' : ''}`}>
                        {isFilterChecked('client_id', c.id) && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                      </div>
                      <input
                        type="checkbox"
                        checked={isFilterChecked('client_id', c.id)}
                        onChange={(e) => handleFilterChange('client_id', c.id, e.target.checked)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-checkbox-label">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column" style={{ width: 168 }}>
                <div className="filter-column-label">PROJECT</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <div className={`filter-checkbox ${isAllChecked('project_id') ? 'checked' : ''}`}>
                      {isAllChecked('project_id') && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                    </div>
                    <input
                      type="checkbox"
                      checked={isAllChecked('project_id')}
                      onChange={(e) => handleAllChange('project_id', e.target.checked)}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.projects.map(p => (
                    <label className="filter-checkbox-option" key={p.id}>
                      <div className={`filter-checkbox ${isFilterChecked('project_id', p.id) ? 'checked' : ''}`}>
                        {isFilterChecked('project_id', p.id) && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                      </div>
                      <input
                        type="checkbox"
                        checked={isFilterChecked('project_id', p.id)}
                        onChange={(e) => handleFilterChange('project_id', p.id, e.target.checked)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-checkbox-label">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-column-divider" />
              <div className="filter-column" style={{ width: 146 }}>
                <div className="filter-column-label">TASK</div>
                <div className="filter-options">
                  <label className="filter-checkbox-option">
                    <div className={`filter-checkbox ${isAllChecked('status') ? 'checked' : ''}`}>
                      {isAllChecked('status') && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                    </div>
                    <input
                      type="checkbox"
                      checked={isAllChecked('status')}
                      onChange={(e) => handleAllChange('status', e.target.checked)}
                      style={{ display: 'none' }}
                    />
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {filters?.statuses.map(s => (
                    <label className="filter-checkbox-option" key={s.value}>
                      <div className={`filter-checkbox ${isFilterChecked('status', s.value) ? 'checked' : ''}`}>
                        {isFilterChecked('status', s.value) && <span style={{ color: '#fff', fontSize: 10 }}>✓</span>}
                      </div>
                      <input
                        type="checkbox"
                        checked={isFilterChecked('status', s.value)}
                        onChange={(e) => handleFilterChange('status', s.value, e.target.checked)}
                        style={{ display: 'none' }}
                      />
                      <span className="filter-checkbox-label">{s.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-modal-footer-divider" />
            <div className="filter-modal-footer">
              <button className="filter-modal-clear" type="button" onClick={clearFilters}>Clear All</button>
              <button className="filter-modal-apply" type="button" onClick={applyFilters}>
                Apply{getFilterCount() > 0 ? `(${getFilterCount()})` : ''}
              </button>
            </div>
          </div>
        </>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}