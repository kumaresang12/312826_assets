import { useState, useEffect, useCallback, useRef } from 'react';
import { get_tasks, update_task_status, get_filter_options } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskListParams, FilterOptionsResponse, TaskStatus, TaskType } from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 10 });
  const [filterOptions, setFilterOptions] = useState<FilterOptionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const loadTasks = useCallback(async (params: TaskListParams, append = false) => {
    try {
      if (!append) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      const res = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...res.items]);
      } else {
        setTasks(res.items);
      }
      setHasMore(res.page < res.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);
  const loadFilterOptions = useCallback(async () => {
    try {
      const opts = await get_filter_options();
      setFilterOptions(opts);
    } catch (e) {
      console.error('Failed to load filter options', e);
    }
  }, []);
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);
  useEffect(() => {
    setTasks([]);
    setFilters(prev => ({ ...prev, page: 1 }));
    loadTasks({ ...filters, page: 1 });
  }, [filters.search, filters.client_id, filters.project_id, filters.task_type, filters.status, filters.sort_by, filters.order]);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks({ ...filters, page: 1 });
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };
  const handleSort = (key: string) => {
    const validKeys = ['project_name', 'client_name', 'step_name', 'task_type', 'assigned_at'];
    if (!validKeys.includes(key)) return;
    setFilters(prev => ({
      ...prev,
      sort_by: key as TaskListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setToast(`Task marked as ${newStatus}`);
    } catch (e) {
      setToast((e as Error).message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };
  const handleScroll = () => {
    if (!containerRef.current || loadingMore || !hasMore) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      const nextPage = (filters.page || 1) + 1;
      setFilters(prev => ({ ...prev, page: nextPage }));
      loadTasks({ ...filters, page: nextPage }, true);
    }
  };
  const handleRetry = () => {
    loadTasks(filters);
  };
  const getTaskTypePill = (type: TaskType) => {
    switch (type) {
      case 'Review': return 'pill-blue';
      case 'Approve': return 'pill-purple';
      case 'Input Required': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client Name', sortable: true },
    { key: 'project_name', header: 'Project Name', sortable: true },
    { key: 'step_name', header: 'Step Name', sortable: true },
    {
      key: 'task_type',
      header: 'Task Type',
      sortable: true,
      render: (value) => (
        <span className={`pill ${getTaskTypePill(value as TaskType)}`}>{value as string}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <button
          className={`status-btn ${row.status === 'Completed' ? 'completed' : 'pending'}`}
          onClick={() => handleStatusToggle(row)}
          disabled={updatingId === row.id}
        >
          {updatingId === row.id ? '...' : row.status === 'Completed' ? 'Completed' : 'Mark as completed'}
        </button>
      )
    }
  ];
  if (error && tasks.length === 0) {
    return (
      <div className="error-state">
        <p className="error-state-text">{error}</p>
        <button className="btn btn-primary" onClick={handleRetry}>Retry</button>
      </div>
    );
  }
  return (
    <div ref={containerRef} onScroll={handleScroll} style={{ height: 'calc(100vh - 128px)', overflowY: 'auto' }}>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tasks..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.client_id || ''}
          onChange={(e) => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {filterOptions?.clients.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => handleFilterChange('project_id', e.target.value)}
        >
          <option value="">All Projects</option>
          {filterOptions?.projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.task_type || ''}
          onChange={(e) => handleFilterChange('task_type', e.target.value)}
        >
          <option value="">All Task Types</option>
          {TASK_TYPE_OPTIONS.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          sortBy={filters.sort_by}
          sortOrder={filters.order}
          onSort={handleSort}
          loading={loading}
          emptyMessage={filters.search ? 'No matching tasks found' : 'No tasks pending'}
        />
        {loadingMore && (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}