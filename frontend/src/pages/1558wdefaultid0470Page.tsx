import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, get_clients, get_projects, complete_task, reopen_task, delete_task } from '../api-client';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['all']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['all']));
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<Set<string>>(new Set(['all']));
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set(['all']));
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set(['all']));
  const [tempSelectedTaskTypes, setTempSelectedTaskTypes] = useState<Set<string>>(new Set(['all']));

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterData = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        get_clients({ page_size: 50 }),
        get_projects({ page_size: 50 })
      ]);
      setClients(clientsRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      console.error('Failed to load filter data:', e);
    }
  }, []);

  useEffect(() => {
    loadFilterData();
  }, [loadFilterData]);

  useEffect(() => {
    const params: TaskListParams = { search, page, page_size: pageSize, sort_by: sortBy, order: sortOrder };
    if (!selectedClients.has('all') && selectedClients.size > 0) {
      params.client_id = Array.from(selectedClients)[0];
    }
    if (!selectedProjects.has('all') && selectedProjects.size > 0) {
      params.project_id = Array.from(selectedProjects)[0];
    }
    if (!selectedTaskTypes.has('all') && selectedTaskTypes.size > 0) {
      params.task_type = Array.from(selectedTaskTypes)[0];
    }
    loadTasks(params);
  }, [loadTasks, page, pageSize, sortBy, sortOrder, selectedClients, selectedProjects, selectedTaskTypes]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      const params: TaskListParams = { search: value, page: 1, page_size: pageSize, sort_by: sortBy, order: sortOrder };
      if (!selectedClients.has('all') && selectedClients.size > 0) {
        params.client_id = Array.from(selectedClients)[0];
      }
      if (!selectedProjects.has('all') && selectedProjects.size > 0) {
        params.project_id = Array.from(selectedProjects)[0];
      }
      if (!selectedTaskTypes.has('all') && selectedTaskTypes.size > 0) {
        params.task_type = Array.from(selectedTaskTypes)[0];
      }
      loadTasks(params);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (field: string) => {
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setSortOrder(newOrder);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = Number(e.target.value);
    setPageSize(newSize);
    setPage(1);
  };

  const handleComplete = async (taskId: string) => {
    setPendingAction(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      setToast('Task marked as completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPendingAction(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleReopen = async (taskId: string) => {
    setPendingAction(taskId);
    try {
      const updated = await reopen_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      setToast('Task reopened');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPendingAction(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    setPendingAction(taskId);
    try {
      await delete_task(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setPendingAction(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openFilterPanel = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedTaskTypes(new Set(selectedTaskTypes));
    setIsFilterOpen(true);
  };

  const handleClientToggle = (clientId: string) => {
    setTempSelectedClients(prev => {
      const next = new Set(prev);
      if (clientId === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(clientId)) {
        next.delete(clientId);
        if (next.size === 0) next.add('all');
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const handleProjectToggle = (projectId: string) => {
    setTempSelectedProjects(prev => {
      const next = new Set(prev);
      if (projectId === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(projectId)) {
        next.delete(projectId);
        if (next.size === 0) next.add('all');
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const handleTaskTypeToggle = (taskType: string) => {
    setTempSelectedTaskTypes(prev => {
      const next = new Set(prev);
      if (taskType === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(taskType)) {
        next.delete(taskType);
        if (next.size === 0) next.add('all');
      } else {
        next.add(taskType);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setTempSelectedClients(new Set(['all']));
    setTempSelectedProjects(new Set(['all']));
    setTempSelectedTaskTypes(new Set(['all']));
  };

  const handleApplyFilters = () => {
    setSelectedClients(new Set(tempSelectedClients));
    setSelectedProjects(new Set(tempSelectedProjects));
    setSelectedTaskTypes(new Set(tempSelectedTaskTypes));
    setPage(1);
    setIsFilterOpen(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (!tempSelectedClients.has('all')) count += tempSelectedClients.size;
    if (!tempSelectedProjects.has('all')) count += tempSelectedProjects.size;
    if (!tempSelectedTaskTypes.has('all')) count += tempSelectedTaskTypes.size;
    return count;
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'REVIEW': return 'review';
      case 'APPROVAL': return 'approval';
      case 'INPUT_REQUIRED': return 'input-required';
      case 'COMPLETED': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'REVIEW': return 'Review';
      case 'APPROVAL': return 'Approval';
      case 'INPUT_REQUIRED': return 'Input Required';
      case 'COMPLETED': return 'Completed';
      default: return status;
    }
  };

  const startPage = (page - 1) * pageSize + 1;
  const endPage = Math.min(page * pageSize, totalItems);

  const taskTypeOptions = [
    { value: 'REVIEW', label: 'Review' },
    { value: 'APPROVAL', label: 'Approval' },
    { value: 'INPUT_REQUIRED', label: 'Input Required' }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn" onClick={openFilterPanel} style={{ borderColor: 'var(--color-secondary)' }}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="List" />
          </button>
          <div className="view-toggle-divider"></div>
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('grouped');
              navigate('/worklist/grouped');
            }}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="Grid" />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="loading-container">Loading tasks...</div>
      ) : error ? (
        <div className="error-container">{error}</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-text">No tasks found.</p>
        </div>
      ) : (
        <>
          <div className="data-table-container" style={{ margin: '0 8px' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '265px' }}>
                    <div className="th-content">
                      <span>Client</span>
                      <button onClick={() => handleSort('client_name')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                      </button>
                    </div>
                  </th>
                  <th style={{ width: '265px' }}>
                    <div className="th-content">
                      <span>Project</span>
                      <button onClick={() => handleSort('project_name')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                      </button>
                    </div>
                  </th>
                  <th style={{ width: '221px' }}>
                    <div className="th-content">
                      <span>Step</span>
                      <button onClick={() => handleSort('step_name')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                      </button>
                    </div>
                  </th>
                  <th style={{ width: '220px' }}>
                    <div className="th-content">
                      <span>Task</span>
                      <button onClick={() => handleSort('task_name')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <img src={`${BASE}/icons/svg-109.svg`} alt="Sort" className="sort-icon" />
                      </button>
                    </div>
                  </th>
                  <th style={{ width: '160px' }}>
                    <span>Status</span>
                  </th>
                  <th style={{ width: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="client-cell">{task.client_name}</td>
                    <td>{task.project_name}</td>
                    <td>{task.step_name}</td>
                    <td>
                      <div className="status-cell">
                        <span className={`status-dot ${getStatusClass(task.status)}`}></span>
                        <span className="status-text">{getStatusLabel(task.task_type)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="action-cell">
                        {task.status === 'COMPLETED' ? (
                          <button
                            className="completed-badge"
                            onClick={() => handleReopen(task.id)}
                            disabled={pendingAction === task.id}
                          >
                            <span>Completed</span>
                            <img src={`${BASE}/icons/svg-114.svg`} alt="" />
                          </button>
                        ) : (
                          <button
                            className="mark-completed-btn"
                            onClick={() => handleComplete(task.id)}
                            disabled={pendingAction === task.id}
                          >
                            {pendingAction === task.id ? 'Saving...' : 'Mark as Completed'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {startPage}–{endPage} of {totalItems} results
              </span>
              <div className="page-size-selector">
                <span className="pagination-text">Results per page</span>
                <select
                  className="page-size-select"
                  value={pageSize}
                  onChange={handlePageSizeChange}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                <img src={`${BASE}/icons/svg-125.svg`} alt="Previous" />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${page === p ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  <span>{p}</span>
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                <img src={`${BASE}/icons/svg-126.svg`} alt="Next" />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
      {isFilterOpen && (
        <div className="filter-overlay" onClick={() => setIsFilterOpen(false)}>
          <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-label">CLIENT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.has('all')}
                      onChange={() => handleClientToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {clients.slice(0, 4).map((client) => (
                    <label key={client.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedClients.has(client.id)}
                        onChange={() => handleClientToggle(client.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span className="filter-checkbox-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">PROJECT</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.has('all')}
                      onChange={() => handleProjectToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {projects.slice(0, 5).map((project) => (
                    <label key={project.id} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedProjects.has(project.id)}
                        onChange={() => handleProjectToggle(project.id)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span className="filter-checkbox-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-label">TASK</span>
                <div className="filter-checkbox-list">
                  <label className="filter-checkbox-item">
                    <input
                      type="checkbox"
                      checked={tempSelectedTaskTypes.has('all')}
                      onChange={() => handleTaskTypeToggle('all')}
                    />
                    <span className="filter-checkbox-custom"></span>
                    <span className="filter-checkbox-label">All</span>
                  </label>
                  {taskTypeOptions.map((opt) => (
                    <label key={opt.value} className="filter-checkbox-item">
                      <input
                        type="checkbox"
                        checked={tempSelectedTaskTypes.has(opt.value)}
                        onChange={() => handleTaskTypeToggle(opt.value)}
                      />
                      <span className="filter-checkbox-custom"></span>
                      <span className="filter-checkbox-label">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearAll}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply({getActiveFilterCount()})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}