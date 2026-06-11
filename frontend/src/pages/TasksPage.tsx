import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_tasks, get_clients, get_projects, update_task } from '../api-client';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse, TaskStatus, TaskType } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getTaskTypePillClass(type: TaskType): string {
  switch (type) {
    case 'Review': return 'pill pill-blue';
    case 'Approve': return 'pill pill-green';
    case 'Input Required': return 'pill pill-orange';
    default: return 'pill pill-gray';
  }
}
function getStatusPillClass(status: TaskStatus): string {
  return status === 'Completed' ? 'pill pill-green pill-clickable' : 'pill pill-gray pill-clickable';
}
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    client_id: searchParams.get('client_id') || '',
    project_id: searchParams.get('project_id') || '',
    task_type: (searchParams.get('task_type') as TaskType) || undefined,
    sort_by: 'assigned_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const loadTasks = useCallback(async (params: TaskListParams, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...data.items]);
      } else {
        setTasks(data.items);
      }
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);
  const loadDropdowns = useCallback(async () => {
    try {
      const [clientsData, projectsData] = await Promise.all([
        get_clients({ page_size: 100 }),
        get_projects({ page_size: 100 })
      ]);
      setClients(clientsData.items);
      setProjects(projectsData.items);
    } catch (e) {
      console.error('Failed to load dropdowns', e);
    }
  }, []);
  useEffect(() => {
    loadDropdowns();
  }, [loadDropdowns]);
  useEffect(() => {
    loadTasks(filters);
    const interval = setInterval(() => {
      loadTasks(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !loadingMore && page < totalPages) {
        const nextPage = page + 1;
        loadTasks({ ...filters, page: nextPage }, true);
      }
    });
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => observerRef.current?.disconnect();
  }, [page, totalPages, loadingMore, filters, loadTasks]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
      setSearchParams(prev => {
        if (value) prev.set('search', value);
        else prev.delete('search');
        return prev;
      });
    }, 300);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
    setSearchParams(prev => {
      if (value) prev.set(key, value);
      else prev.delete(key);
      return prev;
    });
  };
  const handleSort = (key: keyof TaskResponse) => {
    const sortableKeys = ['project_name', 'client_name', 'step_name', 'task_type'];
    if (!sortableKeys.includes(key as string)) return;
    setFilters(prev => ({
      ...prev,
      sort_by: key as TaskListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTask(task.id);
    const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(`Task marked as ${newStatus.toLowerCase()}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTask(null);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client', sortable: true },
    { key: 'project_name', header: 'Project', sortable: true },
    { key: 'step_name', header: 'Step', sortable: true },
    {
      key: 'task_type',
      header: 'Type',
      sortable: true,
      render: (_, row) => <span className={getTaskTypePillClass(row.task_type)}>{row.task_type}</span>
    },
    {
      key: 'status',
      header: 'Status',
      sortable: false,
      render: (_, row) => (
        <span
          className={getStatusPillClass(row.status)}
          onClick={(e) => { e.stopPropagation(); handleStatusToggle(row); }}
          style={{ opacity: updatingTask === row.id ? 0.5 : 1 }}
        >
          {updatingTask === row.id ? 'Updating...' : row.status}
        </span>
      )
    }
  ];
  if (error && tasks.length === 0) {
    return (
      <div className="error-state">
        <p>Unable to load tasks. {error}</p>
        <button className="btn btn-primary" onClick={() => loadTasks(filters)}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tasks..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.client_id || ''}
          onChange={e => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={e => handleFilterChange('project_id', e.target.value)}
        >
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.task_type || ''}
          onChange={e => handleFilterChange('task_type', e.target.value)}
        >
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <span style={{ marginLeft: 'auto', color: 'var(--color-text-secondary)', fontSize: 14 }}>
          {total} task{total !== 1 ? 's' : ''}
        </span>
      </div>
      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        onSort={handleSort}
        sortBy={filters.sort_by as keyof TaskResponse}
        sortOrder={filters.order}
        emptyMessage={filters.search ? 'No matching tasks found' : 'No tasks pending'}
      />
      <div ref={loadMoreRef} style={{ height: 20, marginTop: 16 }}>
        {loadingMore && (
          <div className="loading-spinner">
            <div className="spinner" />
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}