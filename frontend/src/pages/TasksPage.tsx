import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_tasks, get_clients, get_projects, update_task } from '../api-client';
import DataTable from '../components/DataTable';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse, TaskType, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    client_id: searchParams.get('client_id') || '',
    project_id: searchParams.get('project_id') || '',
    task_type: (searchParams.get('task_type') as TaskType) || undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    sort_by: 'assigned_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadTasks = useCallback(async (params: TaskListParams, append = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);
      const cleanParams: TaskListParams = { ...params };
      if (!cleanParams.search) delete cleanParams.search;
      if (!cleanParams.client_id) delete cleanParams.client_id;
      if (!cleanParams.project_id) delete cleanParams.project_id;
      if (!cleanParams.task_type) delete cleanParams.task_type;
      if (!cleanParams.status) delete cleanParams.status;
      const data = await get_tasks(cleanParams);
      if (append) {
        setTasks(prev => [...prev, ...data.items]);
      } else {
        setTasks(data.items);
      }
      setTotalPages(data.total_pages);
      setCurrentPage(data.page);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [clientsData, projectsData] = await Promise.all([
          get_clients(),
          get_projects()
        ]);
        setClients(clientsData.items);
        setProjects(projectsData.items);
      } catch (e) {
        console.error('Failed to load dropdowns:', e);
      }
    };
    loadDropdowns();
  }, []);
  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);
  useEffect(() => {
    const interval = setInterval(() => {
      loadTasks(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [filters, loadTasks]);
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !loadingMore && currentPage < totalPages) {
        setFilters(prev => ({ ...prev, page: currentPage + 1 }));
        loadTasks({ ...filters, page: currentPage + 1 }, true);
      }
    });
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => observerRef.current?.disconnect();
  }, [currentPage, totalPages, loadingMore, filters, loadTasks]);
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
  const handleSort = (key: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: key as TaskListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handleStatusToggle = async (task: TaskResponse) => {
    const newStatus: TaskStatus = task.status === 'Mark as completed' ? 'Completed' : 'Mark as completed';
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      showToast('Task status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getTaskTypePillClass = (type: TaskType) => {
    switch (type) {
      case 'Review': return 'pill-info';
      case 'Approve': return 'pill-purple';
      case 'Input Required': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  const getStatusPillClass = (status: TaskStatus) => {
    return status === 'Completed' ? 'pill-success' : 'pill-warning';
  };
  const columns = [
    { key: 'client_name' as keyof TaskResponse, header: 'Client', sortable: true },
    { key: 'project_name' as keyof TaskResponse, header: 'Project', sortable: true },
    { key: 'step_name' as keyof TaskResponse, header: 'Step', sortable: true },
    {
      key: 'task_type' as keyof TaskResponse,
      header: 'Type',
      sortable: true,
      render: (value: TaskResponse[keyof TaskResponse]) => (
        <span className={`pill ${getTaskTypePillClass(value as TaskType)}`}>{value as string}</span>
      )
    },
    {
      key: 'status' as keyof TaskResponse,
      header: 'Status',
      render: (value: TaskResponse[keyof TaskResponse], row: TaskResponse) => (
        <span
          className={`pill pill-clickable ${getStatusPillClass(value as TaskStatus)}`}
          onClick={() => handleStatusToggle(row)}
        >
          {value as string}
        </span>
      )
    }
  ];
  if (error && !loading) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Unable to load tasks</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => loadTasks(filters)}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Worklist</h1>
          <p className="page-subtitle">Manage your assigned tasks</p>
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
            className="input input-with-icon"
            placeholder="Search tasks..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select
          className="select"
          value={filters.client_id || ''}
          onChange={(e) => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="select"
          value={filters.project_id || ''}
          onChange={(e) => handleFilterChange('project_id', e.target.value)}
        >
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="select"
          value={filters.task_type || ''}
          onChange={(e) => handleFilterChange('task_type', e.target.value)}
        >
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        sortBy={filters.sort_by}
        sortOrder={filters.order}
        onSort={handleSort}
        emptyMessage={filters.search ? 'No matching tasks found' : 'No tasks pending'}
      />
      {currentPage < totalPages && (
        <div ref={loadMoreRef} className="scroll-loader">
          {loadingMore && <div className="loading-spinner" />}
        </div>
      )}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}