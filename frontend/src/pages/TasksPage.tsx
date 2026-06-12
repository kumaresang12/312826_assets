import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse, TaskType, TaskStatus, TaskSortBy, Order } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    client_id: searchParams.get('client_id') || '',
    project_id: searchParams.get('project_id') || '',
    task_type: (searchParams.get('task_type') as TaskType) || undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    sort_by: 'assigned_at' as TaskSortBy,
    order: 'desc' as Order,
    page: 1,
    page_size: 20,
  });
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadTasks = useCallback(async (params: TaskListParams, append = false) => {
    try {
      if (!append) setLoading(true);
      const cleanParams: TaskListParams = {};
      if (params.search) cleanParams.search = params.search;
      if (params.client_id) cleanParams.client_id = params.client_id;
      if (params.project_id) cleanParams.project_id = params.project_id;
      if (params.task_type) cleanParams.task_type = params.task_type;
      if (params.status) cleanParams.status = params.status;
      if (params.sort_by) cleanParams.sort_by = params.sort_by;
      if (params.order) cleanParams.order = params.order;
      cleanParams.page = params.page || 1;
      cleanParams.page_size = params.page_size || 20;
      const data = await get_tasks(cleanParams);
      if (append) {
        setTasks((prev) => [...prev, ...data.items]);
      } else {
        setTasks(data.items);
      }
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setHasMore(data.page < data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [clientsData, projectsData] = await Promise.all([get_clients(), get_projects()]);
        setClients(clientsData.items);
        setProjects(projectsData.items);
      } catch (e) {
        console.error('Failed to load dropdowns', e);
      }
    };
    loadDropdowns();
  }, []);
  useEffect(() => {
    loadTasks(filters);
    setPage(1);
  }, [filters, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshing(true);
      loadTasks({ ...filters, page: 1 });
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          const nextPage = page + 1;
          setPage(nextPage);
          loadTasks({ ...filters, page: nextPage }, true);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, loading, page, filters, loadTasks]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
      setSearchParams((prev) => {
        if (value) prev.set('search', value);
        else prev.delete('search');
        return prev;
      });
    }, 300);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
    setSearchParams((prev) => {
      if (value) prev.set(key, value);
      else prev.delete(key);
      return prev;
    });
  };
  const handleSort = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: key as TaskSortBy,
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const handleClearFilters = () => {
    setFilters({
      search: '',
      client_id: '',
      project_id: '',
      task_type: undefined,
      status: undefined,
      sort_by: 'assigned_at',
      order: 'desc',
      page: 1,
      page_size: 20,
    });
    setSearchParams({});
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    const newStatus: TaskStatus = task.status === 'Mark as completed' ? 'Completed' : 'Mark as completed';
    setUpdatingId(task.id);
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };
  const columns = [
    { key: 'client_name' as keyof TaskResponse, header: 'Client', sortable: true },
    { key: 'project_name' as keyof TaskResponse, header: 'Project', sortable: true },
    { key: 'step_name' as keyof TaskResponse, header: 'Step', sortable: true },
    {
      key: 'task_type' as keyof TaskResponse,
      header: 'Type',
      sortable: true,
      render: (value: TaskResponse[keyof TaskResponse]) => {
        const type = value as TaskType;
        const colorClass = type === 'Review' ? 'badge-blue' : type === 'Approve' ? 'badge-purple' : 'badge-orange';
        return <span className={`badge ${colorClass}`}>{type}</span>;
      },
    },
    {
      key: 'status' as keyof TaskResponse,
      header: 'Status',
      render: (value: TaskResponse[keyof TaskResponse], row: TaskResponse) => {
        const status = value as TaskStatus;
        const isUpdating = updatingId === row.id;
        return (
          <span
            className={`badge badge-clickable ${status === 'Completed' ? 'badge-success' : 'badge-warning'}`}
            onClick={() => !isUpdating && handleStatusToggle(row)}
            style={{ opacity: isUpdating ? 0.5 : 1, cursor: isUpdating ? 'wait' : 'pointer' }}
          >
            {isUpdating ? 'Updating...' : status}
          </span>
        );
      },
    },
  ];
  const hasActiveFilters = filters.search || filters.client_id || filters.project_id || filters.task_type || filters.status;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Worklist</h2>
        <div className="refresh-indicator" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {refreshing && (
            <span className="refresh-indicator active">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
              Refreshing...
            </span>
          )}
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Auto-refresh: 60s</span>
        </div>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="input"
            placeholder="Search tasks..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select className="select" value={filters.client_id || ''} onChange={(e) => handleFilterChange('client_id', e.target.value)}>
          <option value="">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select className="select" value={filters.project_id || ''} onChange={(e) => handleFilterChange('project_id', e.target.value)}>
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select className="select" value={filters.task_type || ''} onChange={(e) => handleFilterChange('task_type', e.target.value)}>
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm" onClick={handleClearFilters}>
            Clear Filters
          </button>
        )}
      </div>
      {error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <div className="empty-state-title">Unable to load tasks</div>
          <div className="empty-state-text">{error}</div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => loadTasks(filters)}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <DataTable
            data={tasks}
            columns={columns}
            loading={loading && page === 1}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            emptyMessage={hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
          />
          {hasMore && !loading && (
            <div ref={loaderRef} style={{ padding: '20px', textAlign: 'center' }}>
              <div className="loading-skeleton" style={{ width: '100px', height: '20px', margin: '0 auto' }} />
            </div>
          )}
          {!loading && tasks.length > 0 && (
            <div style={{ padding: '16px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
              Showing {tasks.length} of {total} tasks
            </div>
          )}
        </>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}