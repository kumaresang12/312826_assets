import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_tasks, complete_task, get_clients, get_projects } from '../api-client';
import type { Task, TaskListParams, TaskStatus, Client, Project } from '../types';

const STATUS_LABELS: Record<TaskStatus, string> = {
  review: 'Review',
  approval: 'Approval',
  input_required: 'Input Required',
  completed: 'Completed'
};

const TASK_STATUS_OPTIONS: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'review', label: 'Review' },
  { value: 'approval', label: 'Approval' },
  { value: 'input_required', label: 'Input Required' }
];

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<TaskListParams['sort_by']>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [completing, setCompleting] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(new Set());
  const [tempSelectedClients, setTempSelectedClients] = useState<Set<string>>(new Set());
  const [tempSelectedProjects, setTempSelectedProjects] = useState<Set<string>>(new Set());
  const [tempSelectedStatuses, setTempSelectedStatuses] = useState<Set<string>>(new Set());

  useEffect(() => {
    get_clients({ page_size: 50 }).then(r => setClients(r.items)).catch(() => {});
    get_projects({ page_size: 50 }).then(r => setProjects(r.items)).catch(() => {});
  }, []);

  const loadTasks = async (params: TaskListParams) => {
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
  };

  useEffect(() => {
    const clientId = selectedClients.size === 1 ? Array.from(selectedClients)[0] : undefined;
    const projectId = selectedProjects.size === 1 ? Array.from(selectedProjects)[0] : undefined;
    const status = selectedStatuses.size === 1 ? Array.from(selectedStatuses)[0] as TaskStatus : undefined;
    loadTasks({ search, sort_by: sortBy, order: sortOrder, page, page_size: pageSize, client_id: clientId, project_id: projectId, status });
  }, [sortBy, sortOrder, page, pageSize, selectedClients, selectedProjects, selectedStatuses]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      const clientId = selectedClients.size === 1 ? Array.from(selectedClients)[0] : undefined;
      const projectId = selectedProjects.size === 1 ? Array.from(selectedProjects)[0] : undefined;
      const status = selectedStatuses.size === 1 ? Array.from(selectedStatuses)[0] as TaskStatus : undefined;
      loadTasks({ search: value, sort_by: sortBy, order: sortOrder, page: 1, page_size: pageSize, client_id: clientId, project_id: projectId, status });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    const newOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(key as TaskListParams['sort_by']);
    setSortOrder(newOrder);
  };

  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      const updated = await complete_task(taskId);
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      setToast('Task marked as completed');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setCompleting(null);
    }
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setPage(1);
  };

  const handleViewModeChange = (mode: 'flat' | 'grouped') => {
    if (mode === 'grouped') {
      navigate('/worklist/grouped');
    } else {
      setViewMode(mode);
    }
  };

  const openFilter = () => {
    setTempSelectedClients(new Set(selectedClients));
    setTempSelectedProjects(new Set(selectedProjects));
    setTempSelectedStatuses(new Set(selectedStatuses));
    setFilterOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedClients(tempSelectedClients);
    setSelectedProjects(tempSelectedProjects);
    setSelectedStatuses(tempSelectedStatuses);
    setPage(1);
    setFilterOpen(false);
  };

  const handleClearFilters = () => {
    setTempSelectedClients(new Set());
    setTempSelectedProjects(new Set());
    setTempSelectedStatuses(new Set());
  };

  const toggleTempClient = (id: string) => {
    setTempSelectedClients(prev => {
      const next = new Set(prev);
      if (id === 'all') {
        return new Set();
      }
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTempProject = (id: string) => {
    setTempSelectedProjects(prev => {
      const next = new Set(prev);
      if (id === 'all') {
        return new Set();
      }
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTempStatus = (status: string) => {
    setTempSelectedStatuses(prev => {
      const next = new Set(prev);
      if (status === 'all') {
        return new Set();
      }
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const activeFilterCount = selectedClients.size + selectedProjects.size + selectedStatuses.size;
  const tempFilterCount = tempSelectedClients.size + tempSelectedProjects.size + tempSelectedStatuses.size;
  const showingFrom = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const showingTo = Math.min(page * pageSize, totalItems);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-container">
          <img src={`${BASE}/icons/svg-106.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <button className="toolbar-btn toolbar-btn-filter" onClick={openFilter} style={{ borderColor: activeFilterCount > 0 ? 'var(--color-secondary)' : undefined }}>
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'flat' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('flat')}
          >
            <img src={`${BASE}/icons/svg-107.svg`} alt="list" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => handleViewModeChange('grouped')}
          >
            <img src={`${BASE}/icons/svg-108.svg`} alt="grouped" />
          </button>
        </div>
      </div>
      <div className="data-table-container">
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : error ? (
          <div className="empty-state">
            <span className="empty-state-text">{error}</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-text">No tasks found.</span>
          </div>
        ) : (
          <table className="data-table">
            <thead className="data-table-header">
              <tr>
                <th style={{ width: 265 }}>
                  <button className="sortable-header" onClick={() => handleSort('client_name')}>
                    Client
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                  </button>
                </th>
                <th style={{ width: 265 }}>
                  <button className="sortable-header" onClick={() => handleSort('project_name')}>
                    Project
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                  </button>
                </th>
                <th style={{ width: 221 }}>
                  <button className="sortable-header" onClick={() => handleSort('step_name')}>
                    Step
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                  </button>
                </th>
                <th style={{ width: 220 }}>
                  <button className="sortable-header" onClick={() => handleSort('task_name')}>
                    Task
                    <img src={`${BASE}/icons/svg-109.svg`} alt="sort" className="sort-icon" />
                  </button>
                </th>
                <th style={{ width: 160 }}>Status</th>
                <th style={{ width: 160 }}></th>
              </tr>
            </thead>
            <tbody className="data-table-body">
              {tasks.map(task => (
                <tr key={task.id}>
                  <td><span className="cell-client">{task.client_name}</span></td>
                  <td><span className="cell-text">{task.project_name}</span></td>
                  <td><span className="cell-text">{task.step_name}</span></td>
                  <td>
                    <div className="status-badge">
                      <span className={`status-dot ${task.status}`} />
                      <span className="status-text">{STATUS_LABELS[task.status]}</span>
                    </div>
                  </td>
                  <td>
                    {task.status === 'completed' ? (
                      <span className="btn-completed">
                        Completed
                        <img src={`${BASE}/icons/svg-114.svg`} alt="check" />
                      </span>
                    ) : (
                      <button
                        className="btn-mark-complete"
                        onClick={() => handleComplete(task.id)}
                        disabled={completing === task.id}
                      >
                        {completing === task.id ? 'Completing...' : 'Mark as Completed'}
                      </button>
                    )}
                  </td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="pagination-container">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {showingFrom}–{showingTo} of {totalItems} results
          </span>
          <div className="pagination-per-page">
            <span className="pagination-text">Results per page</span>
            <select
              className="pagination-select"
              value={pageSize}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <img src={`${BASE}/icons/image.svg`} alt="dropdown" className="pagination-select-icon" />
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >
            <img src={`${BASE}/icons/svg-125.svg`} alt="prev" />
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              className={`pagination-page ${page === p ? 'active' : ''}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="pagination-btn"
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
          >
            <img src={`${BASE}/icons/svg-126.svg`} alt="next" />
          </button>
        </div>
      </div>
      <footer className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
      {filterOpen && (
        <div className="filter-overlay" onClick={() => setFilterOpen(false)}>
          <div className="filter-panel" onClick={e => e.stopPropagation()}>
            <div className="filter-panel-header">
              <span className="filter-panel-title">Filters</span>
            </div>
            <div className="filter-panel-content">
              <div className="filter-column">
                <span className="filter-column-title">CLIENT</span>
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={tempSelectedClients.size === 0}
                    onChange={() => toggleTempClient('all')}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {clients.slice(0, 4).map(client => (
                  <label key={client.id} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedClients.has(client.id)}
                      onChange={() => toggleTempClient(client.id)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{client.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-column">
                <span className="filter-column-title">PROJECT</span>
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={tempSelectedProjects.size === 0}
                    onChange={() => toggleTempProject('all')}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {projects.slice(0, 5).map(project => (
                  <label key={project.id} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedProjects.has(project.id)}
                      onChange={() => toggleTempProject(project.id)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{project.name}</span>
                  </label>
                ))}
              </div>
              <div className="filter-column">
                <span className="filter-column-title">TASK</span>
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={tempSelectedStatuses.size === 0}
                    onChange={() => toggleTempStatus('all')}
                  />
                  <span className="filter-checkbox-custom" />
                  <span className="filter-checkbox-label">All</span>
                </label>
                {TASK_STATUS_OPTIONS.filter(s => s.value !== '').map(status => (
                  <label key={status.value} className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={tempSelectedStatuses.has(status.value)}
                      onChange={() => toggleTempStatus(status.value)}
                    />
                    <span className="filter-checkbox-custom" />
                    <span className="filter-checkbox-label">{status.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="filter-panel-footer">
              <button className="filter-clear-btn" onClick={handleClearFilters}>Clear All</button>
              <button className="filter-apply-btn" onClick={handleApplyFilters}>
                Apply{tempFilterCount > 0 ? `(${tempFilterCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}