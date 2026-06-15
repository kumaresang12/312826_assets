import { useState, useEffect, useCallback, useRef } from 'react';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse, TaskStatus, SortBy, Order } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'assigned_at',
    order: 'desc',
  });
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadClients = useCallback(async () => {
    try {
      const res = await get_clients();
      setClients(res.items);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  }, []);
  const loadProjects = useCallback(async (clientId?: string) => {
    try {
      const res = await get_projects(clientId ? { client_id: clientId } : {});
      setProjects(res.items);
    } catch (e) {
      console.error('Failed to load projects:', e);
    }
  }, []);
  const loadTasks = useCallback(async (params: TaskListParams, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);
    setError(null);
    try {
      const res = await get_tasks(params);
      if (append) {
        setTasks((prev) => [...prev, ...res.items]);
      } else {
        setTasks(res.items);
      }
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Failed to load tasks');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);
  useEffect(() => {
    loadClients();
    loadProjects();
  }, [loadClients, loadProjects]);
  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      loadTasks({ ...filters, page: 1 });
    }, 60000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [filters, loadTasks]);
  useEffect(() => {
    if (filters.client_id) {
      loadProjects(filters.client_id);
    } else {
      loadProjects();
    }
  }, [filters.client_id, loadProjects]);
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore && filters.page && filters.page < totalPages) {
          setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }));
          loadTasks({ ...filters, page: (filters.page || 1) + 1 }, true);
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [loading, loadingMore, filters, totalPages, loadTasks]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
      setTasks([]);
    }, 300);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
    setTasks([]);
  };
  const handleClearFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, page_size: 20, sort_by: 'assigned_at', order: 'desc' });
    setTasks([]);
  };
  const handleSort = (key: string) => {
    const newOrder: Order = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters((prev) => ({ ...prev, sort_by: key as SortBy, order: newOrder, page: 1 }));
    setTasks([]);
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'Mark as completed' ? 'Completed' : 'Mark as completed';
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      setToast({ message: `Task marked as ${newStatus.toLowerCase()}`, type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message || 'Failed to update status', type: 'error' });
    } finally {
      setUpdatingTask(null);
    }
  };
  const getTaskTypePillClass = (type: string) => {
    switch (type) {
      case 'Review': return 'pill pill-review';
      case 'Approve': return 'pill pill-approve';
      case 'Provide Input': return 'pill pill-input';
      default: return 'pill';
    }
  };
  const columns: Column<TaskResponse>[] = [
    {
      key: 'client_name',
      header: 'Task',
      sortable: true,
      render: (_, row) => (
        <div className="task-info">
          <span className="task-client">{row.client_name}</span>
          <span className="task-project">{row.project_name}</span>
          <span className="task-step">{row.step_name}</span>
        </div>
      ),
    },
    {
      key: 'task_type',
      header: 'Type',
      sortable: true,
      render: (value) => <span className={getTaskTypePillClass(String(value))}>{String(value)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <button
          className={`pill status-pill ${row.status === 'Completed' ? 'status-completed' : 'status-pending'}`}
          onClick={() => handleStatusToggle(row)}
          disabled={updatingTask === row.id}
        >
          {updatingTask === row.id ? 'Updating...' : row.status}
        </button>
      ),
    },
    {
      key: 'assigned_at',
      header: 'Assigned',
      sortable: true,
      render: (value) => new Date(String(value)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    },
  ];
  const hasActiveFilters = searchInput || filters.client_id || filters.project_id || filters.task_type;
  if (error && tasks.length === 0) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Worklist</h1>
          <p className="page-subtitle">Your assigned tasks across all projects</p>
        </header>
        <div className="page-content">
          <div className="data-table-container">
            <div className="error-state">
              <svg className="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4m0 4h.01" />
              </svg>
              <p className="error-title">Unable to load tasks</p>
              <p className="error-text">{error}</p>
              <button className="btn btn-primary" onClick={() => loadTasks(filters)}>
                Try Again
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Worklist</h1>
        <p className="page-subtitle">Your assigned tasks across all projects</p>
      </header>
      <div className="page-content">
        <div className="filters-section">
          <div className="filter-group search">
            <label className="filter-label">Search</label>
            <div className="input-wrapper">
              <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                className="with-icon"
                placeholder="Search by client, project, step..."
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Client</label>
            <select
              value={filters.client_id || ''}
              onChange={(e) => handleFilterChange('client_id', e.target.value)}
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Project</label>
            <select
              value={filters.project_id || ''}
              onChange={(e) => handleFilterChange('project_id', e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Task Type</label>
            <select
              value={filters.task_type || ''}
              onChange={(e) => handleFilterChange('task_type', e.target.value)}
            >
              <option value="">All Types</option>
              {TASK_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="filters-actions">
            {hasActiveFilters && (
              <button className="btn btn-ghost" onClick={handleClearFilters}>
                Clear Filters
              </button>
            )}
          </div>
        </div>
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          loading={loading && tasks.length === 0}
          sortBy={filters.sort_by}
          order={filters.order}
          onSort={handleSort}
          emptyMessage={hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
        />
        {tasks.length > 0 && (
          <div className="table-footer">
            <span className="table-info">
              Showing {tasks.length} of {total} tasks
            </span>
          </div>
        )}
        {filters.page && filters.page < totalPages && (
          <div ref={loadMoreRef} className="load-more-trigger">
            {loadingMore && <div className="spinner" style={{ width: '24px', height: '24px' }} />}
          </div>
        )}
      </div>
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}