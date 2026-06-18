import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, TaskListParams, ClientResponse, ProjectResponse, TaskStatus } from '../types';

const TASK_TYPE_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;

const TASK_TYPE_COLORS: Record<string, string> = {
  'Review': '#3B82F6',
  'Approve': '#10B981',
  'Input Required': '#F59E0B'
};

const STATUS_COLORS: Record<string, string> = {
  'Mark as completed': '#6B7280',
  'Completed': '#10B981'
};

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const hasFilters = search || clientFilter || projectFilter || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!append) setIsLoading(true);
    setError(null);
    try {
      const params: TaskListParams = {
        page,
        page_size: 10,
        sort_by: sortBy as TaskListParams['sort_by'],
        order: sortOrder
      };
      if (search) params.search = search;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0] as TaskListParams['task_type'];
      const res = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...res.items]);
      } else {
        setTasks(res.items);
      }
      setCurrentPage(res.pagination.page);
      setTotalPages(res.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [search, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  useEffect(() => {
    const loadInitial = async () => {
      setIsLoading(true);
      try {
        const [tasksRes, clientsRes, projectsRes] = await Promise.all([
          get_tasks({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' }),
          get_clients(),
          get_projects({ page: 1, page_size: 100 })
        ]);
        setTasks(tasksRes.items);
        setCurrentPage(tasksRes.pagination.page);
        setTotalPages(tasksRes.pagination.total_pages);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchTasks(1, false);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder, fetchTasks]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && currentPage < totalPages && !isLoading) {
        fetchTasks(currentPage + 1, true);
      }
    }, { threshold: 0.1 });
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [currentPage, totalPages, isLoading, fetchTasks]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const handleFilterChange = (type: 'client' | 'project' | 'taskType', value: string | string[]) => {
    if (type === 'client') setClientFilter(value as string || null);
    else if (type === 'project') setProjectFilter(value as string || null);
    else if (type === 'taskType') setTaskTypeFilter(value as string[]);
  };

  const handleSort = (field: keyof TaskResponse, order: 'asc' | 'desc') => {
    setSortBy(field as string);
    setSortOrder(order);
  };

  const handleStatusToggle = async (task: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setUpdatingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
      setToast(`Task ${newStatus === 'Completed' ? 'completed' : 'reopened'}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleRetry = () => {
    fetchTasks(1, false);
  };

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/projects/${task.project_id}/steps/${task.id}`);
  };

  const handleTaskTypeToggle = (type: string) => {
    setTaskTypeFilter(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client' },
    { key: 'project_name', header: 'Project' },
    { key: 'step_name', header: 'Step' },
    {
      key: 'task_type',
      header: 'Task Type',
      render: (value) => (
        <span style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '12px',
          fontWeight: 500,
          color: '#fff',
          background: TASK_TYPE_COLORS[value as string] || '#6B7280'
        }}>
          {value as string}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <button
          onClick={(e) => handleStatusToggle(row, e)}
          disabled={updatingTaskId === row.id}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: '4px 12px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 500,
            color: '#fff',
            background: STATUS_COLORS[value as string] || '#6B7280',
            border: 'none',
            cursor: updatingTaskId === row.id ? 'wait' : 'pointer',
            opacity: updatingTaskId === row.id ? 0.7 : 1
          }}
        >
          {updatingTaskId === row.id ? 'Updating...' : value as string}
        </button>
      )
    }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-accent)' }}>Worklist</h1>
          <p style={{ fontSize: '14px', color: 'var(--color-primary)', marginTop: 'var(--space-1)' }}>
            Manage your pending tasks and assignments
          </p>
        </div>
        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          padding: 'var(--space-4)',
          background: 'var(--color-light)',
          borderRadius: '8px'
        }}>
          <div style={{ flex: '1 1 200px', minWidth: '200px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)', marginBottom: 'var(--space-1)' }}>
              Search
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search tasks..."
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>
          <div style={{ flex: '0 0 180px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)', marginBottom: 'var(--space-1)' }}>
              Client
            </label>
            <select
              value={clientFilter || ''}
              onChange={(e) => handleFilterChange('client', e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                background: '#fff',
                outline: 'none'
              }}
            >
              <option value="">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: '0 0 180px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)', marginBottom: 'var(--space-1)' }}>
              Project
            </label>
            <select
              value={projectFilter || ''}
              onChange={(e) => handleFilterChange('project', e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                background: '#fff',
                outline: 'none'
              }}
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: '0 0 auto' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)', marginBottom: 'var(--space-1)' }}>
              Task Type
            </label>
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              {TASK_TYPE_OPTIONS.map(type => (
                <button
                  key={type}
                  onClick={() => handleTaskTypeToggle(type)}
                  style={{
                    padding: '6px 12px',
                    border: '1px solid var(--color-border)',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 500,
                    background: taskTypeFilter.includes(type) ? TASK_TYPE_COLORS[type] : '#fff',
                    color: taskTypeFilter.includes(type) ? '#fff' : 'var(--color-accent)',
                    cursor: 'pointer'
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && (
          <div className="error-state" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button
              onClick={handleRetry}
              style={{
                padding: '6px 12px',
                background: '#DC2626',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 500
              }}
            >
              Retry
            </button>
          </div>
        )}
        <div className="data-table-wrapper">
          {isLoading && tasks.length === 0 ? (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          ) : !isLoading && tasks.length === 0 ? (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>
                {hasFilters ? 'No matching tasks found' : 'No tasks pending'}
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
                {hasFilters ? 'Try adjusting your filters to see more results.' : 'You\'re all caught up! Check back later for new tasks.'}
              </p>
            </div>
          ) : (
            <>
              <DataTable<TaskResponse>
                columns={columns}
                data={tasks}
                sortable={['client_name', 'project_name', 'step_name', 'task_type']}
                onSort={handleSort}
                onRowClick={handleRowClick}
              />
              {currentPage < totalPages && (
                <div
                  ref={loadMoreRef}
                  style={{
                    height: '48px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary)',
                    fontSize: '14px'
                  }}
                >
                  {isLoading ? 'Loading more...' : 'Scroll for more'}
                </div>
              )}
            </>
          )}
        </div>
        {toast && (
          <div style={{
            position: 'fixed',
            bottom: 'var(--space-6)',
            right: 'var(--space-6)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-accent)',
            color: '#fff',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 500,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000
          }}>
            {toast}
          </div>
        )}
      </div>
      <style>{`
        @keyframes skeleton-pulse {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .data-table-wrapper {
          background: var(--color-secondary);
          border-radius: 8px;
          border: 1px solid var(--color-border);
          overflow: hidden;
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
        }
        .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          font-size: 12px;
          font-weight: 600;
          color: var(--color-primary);
          background: var(--color-light);
          border-bottom: 1px solid var(--color-border);
          white-space: nowrap;
        }
        .data-table th:hover {
          background: rgba(0,0,0,0.04);
        }
        .data-table td {
          padding: var(--space-3) var(--space-4);
          font-size: 14px;
          color: var(--color-accent);
          border-bottom: 1px solid var(--color-border);
        }
        .data-table tbody tr:hover {
          background: rgba(0,0,0,0.02);
        }
        .data-table tbody tr:last-child td {
          border-bottom: none;
        }
        .data-table-empty {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
        .data-table-loading {
          padding: var(--space-8);
          text-align: center;
          color: var(--color-primary);
        }
      `}</style>
    </Layout>
  );
}