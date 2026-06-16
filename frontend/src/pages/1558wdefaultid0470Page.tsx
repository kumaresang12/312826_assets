import React, { useState, useEffect, useCallback } from 'react';
import { BASE, list_tasks, complete_task, reopen_task, list_clients, list_projects } from '../api-client';
import type { Task, TaskListParams, TaskStatus, Client, Project } from '../types';

const WorklistPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortBy, setSortBy] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set(['all']));
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set(['all']));
  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(new Set(['all']));
  const [appliedFiltersCount, setAppliedFiltersCount] = useState(0);

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotalItems(res.total_items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterData = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        list_clients({ page_size: 100 }),
        list_projects({ page_size: 100 })
      ]);
      setClients(clientsRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadFilterData();
  }, [loadFilterData]);

  useEffect(() => {
    const params: TaskListParams = {
      page,
      page_size: pageSize,
      view: viewMode
    };
    if (search) params.search = search;
    if (sortBy) {
      params.sort_by = sortBy;
      params.order = sortOrder;
    }
    loadTasks(params);
  }, [page, pageSize, sortBy, sortOrder, viewMode, loadTasks]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      loadTasks({
        search: value,
        page: 1,
        page_size: pageSize,
        view: viewMode,
        sort_by: sortBy || undefined,
        order: sortBy ? sortOrder : undefined
      });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleCompleteTask = async (taskId: string) => {
    setProcessingId(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(tasks.map(t => t.id === taskId ? updated : t));
      setToast('Task marked as completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReopenTask = async (taskId: string) => {
    setProcessingId(taskId);
    try {
      const updated = await reopen_task(taskId);
      setTasks(tasks.map(t => t.id === taskId ? updated : t));
      setToast('Task reopened');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'review';
      case 'approval': return 'approval';
      case 'input_required': return 'input-required';
      case 'completed': return 'completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: TaskStatus): string => {
    switch (status) {
      case 'review': return 'Review';
      case 'approval': return 'Approval';
      case 'input_required': return 'Input Required';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  const toggleClientFilter = (clientId: string) => {
    setSelectedClients(prev => {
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

  const toggleProjectFilter = (projectId: string) => {
    setSelectedProjects(prev => {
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

  const toggleStatusFilter = (status: string) => {
    setSelectedStatuses(prev => {
      const next = new Set(prev);
      if (status === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(status)) {
        next.delete(status);
        if (next.size === 0) next.add('all');
      } else {
        next.add(status);
      }
      return next;
    });
  };

  const clearAllFilters = () => {
    setSelectedClients(new Set(['all']));
    setSelectedProjects(new Set(['all']));
    setSelectedStatuses(new Set(['all']));
  };

  const applyFilters = () => {
    let count = 0;
    if (!selectedClients.has('all')) count += selectedClients.size;
    if (!selectedProjects.has('all')) count += selectedProjects.size;
    if (!selectedStatuses.has('all')) count += selectedStatuses.size;
    setAppliedFiltersCount(count);
    const params: TaskListParams = {
      page: 1,
      page_size: pageSize,
      view: viewMode
    };
    if (search) params.search = search;
    if (!selectedClients.has('all') && selectedClients.size === 1) {
      params.client_id = Array.from(selectedClients)[0];
    }
    if (!selectedProjects.has('all') && selectedProjects.size === 1) {
      params.project_id = Array.from(selectedProjects)[0];
    }
    if (!selectedStatuses.has('all') && selectedStatuses.size === 1) {
      params.status = Array.from(selectedStatuses)[0];
    }
    setPage(1);
    loadTasks(params);
    setIsFilterOpen(false);
  };

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const statusOptions = [
    { id: 'review', label: 'Review' },
    { id: 'approval', label: 'Approval' },
    { id: 'input_required', label: 'Input Required' }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/container-14.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button 
          className={`filter-btn ${isFilterOpen ? 'filter-btn-active' : ''}`} 
          type="button"
          onClick={() => setIsFilterOpen(!isFilterOpen)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.25 4.5H15.75" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M4.5 9H13.5" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M6.75 13.5H11.25" stroke="#1B203C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => setViewMode('flat')}
            type="button"
          >
            <img src={`${BASE}/icons/button-78.svg`} alt="List view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
            type="button"
          >
            <img src={`${BASE}/icons/button-79.svg`} alt="Grid view" />
          </button>
        </div>
      </div>
      <div className="table-filter-wrapper">
        <div className="data-table-container">
          <table className="data-table">
            <thead className="data-table-header">
              <tr>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('client_name')} type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit', color: 'inherit' }}>
                    Client
                    <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="sort-icon" />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('project_name')} type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit', color: 'inherit' }}>
                    Project
                    <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="sort-icon" />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('step_name')} type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit', color: 'inherit' }}>
                    Step
                    <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="sort-icon" />
                  </button>
                </th>
                <th>
                  <button className="sortable-header" onClick={() => handleSort('title')} type="button" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, padding: 0, font: 'inherit', color: 'inherit' }}>
                    Task
                    <img src={`${BASE}/icons/button-80.svg`} alt="Sort" className="sort-icon" />
                  </button>
                </th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="data-table-body">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 20, borderRadius: 4 }} /></td>
                    <td><div className="loading-skeleton" style={{ height: 28, borderRadius: 8, width: 134 }} /></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <p className="empty-state-title">No tasks found</p>
                      <p className="empty-state-text">No tasks assigned to you. Check back later or explore projects.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td>{task.client_name}</td>
                    <td>{task.project_name}</td>
                    <td>{task.step_name}</td>
                    <td>
                      <div className="status-cell">
                        <span className={`status-dot ${getStatusClass(task.status)}`} />
                        <span className="status-text">{getStatusLabel(task.status)}</span>
                      </div>
                    </td>
                    <td>
                      {task.status === 'completed' ? (
                        <button
                          className="action-btn-completed"
                          onClick={() => handleReopenTask(task.id)}
                          disabled={processingId === task.id}
                          type="button"
                        >
                          {processingId === task.id ? 'Processing…' : 'Completed'}
                          <img src={`${BASE}/icons/container-15.svg`} alt="Reopen" />
                        </button>
                      ) : (
                        <button
                          className="action-btn"
                          onClick={() => handleCompleteTask(task.id)}
                          disabled={processingId === task.id}
                          type="button"
                        >
                          {processingId === task.id ? 'Processing…' : 'Mark as Completed'}
                        </button>
                      )}
                    </td>
                    <td></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {isFilterOpen && (
          <div className="filter-panel">
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-section">
                <span className="filter-section-title">CLIENT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={selectedClients.has('all')}
                      onChange={() => toggleClientFilter('all')}
                    />
                    <span className="filter-checkbox-custom">
                      {selectedClients.has('all') && <span className="filter-checkbox-check" />}
                    </span>
                    <span className="filter-option-label">All</span>
                  </label>
                  {clients.slice(0, 4).map(client => (
                    <label key={client.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedClients.has(client.id)}
                        onChange={() => toggleClientFilter(client.id)}
                      />
                      <span className="filter-checkbox-custom">
                        {selectedClients.has(client.id) && <span className="filter-checkbox-check" />}
                      </span>
                      <span className="filter-option-label">{client.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-title">PROJECT</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={selectedProjects.has('all')}
                      onChange={() => toggleProjectFilter('all')}
                    />
                    <span className="filter-checkbox-custom">
                      {selectedProjects.has('all') && <span className="filter-checkbox-check" />}
                    </span>
                    <span className="filter-option-label">All</span>
                  </label>
                  {projects.slice(0, 5).map(project => (
                    <label key={project.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedProjects.has(project.id)}
                        onChange={() => toggleProjectFilter(project.id)}
                      />
                      <span className="filter-checkbox-custom">
                        {selectedProjects.has(project.id) && <span className="filter-checkbox-check" />}
                      </span>
                      <span className="filter-option-label">{project.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <span className="filter-section-title">TASK</span>
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="checkbox"
                      checked={selectedStatuses.has('all')}
                      onChange={() => toggleStatusFilter('all')}
                    />
                    <span className="filter-checkbox-custom">
                      {selectedStatuses.has('all') && <span className="filter-checkbox-check" />}
                    </span>
                    <span className="filter-option-label">All</span>
                  </label>
                  {statusOptions.map(status => (
                    <label key={status.id} className="filter-option">
                      <input
                        type="checkbox"
                        checked={selectedStatuses.has(status.id)}
                        onChange={() => toggleStatusFilter(status.id)}
                      />
                      <span className="filter-checkbox-custom">
                        {selectedStatuses.has(status.id) && <span className="filter-checkbox-check" />}
                      </span>
                      <span className="filter-option-label">{status.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={clearAllFilters} type="button">
                Clear All
              </button>
              <button className="filter-apply-btn" onClick={applyFilters} type="button">
                Apply({appliedFiltersCount > 0 ? appliedFiltersCount : (
                  (!selectedClients.has('all') ? selectedClients.size : 0) +
                  (!selectedProjects.has('all') ? selectedProjects.size : 0) +
                  (!selectedStatuses.has('all') ? selectedStatuses.size : 0)
                ) || 2})
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startItem}–{endItem} of {totalItems} results
          </span>
          <div className="pagination-select-wrapper">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            type="button"
          >
            <img src={`${BASE}/icons/button-94.svg`} alt="Previous" />
          </button>
          {[...Array(Math.min(totalPages, 2))].map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                onClick={() => setPage(pageNum)}
                type="button"
              >
                <span>{pageNum}</span>
              </button>
            );
          })}
          <button
            className="pagination-btn"
            onClick={() => setPage(page + 1)}
            disabled={page >= totalPages}
            type="button"
          >
            <img src={`${BASE}/icons/button-95.svg`} alt="Next" />
          </button>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};

export default WorklistPage;