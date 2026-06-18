import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskListParams } from '../types';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import Layout from '../components/Layout';

const TASK_TYPE_BADGE_COLORS: Record<string, string> = {
  'Review': '#3B82F6',
  'Approve': '#10B981',
  'Input Required': '#F59E0B',
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  'Mark as completed': '#6B7280',
  'Completed': '#10B981',
};

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasFilters = searchTerm !== '' || clientFilter !== null || projectFilter !== null || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const params: TaskListParams = {
        page,
        page_size: 10,
        sort_by: sortBy as TaskListParams['sort_by'],
        order: sortOrder,
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0] as TaskListParams['task_type'];
      const response = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...response.items]);
      } else {
        setTasks(response.items);
      }
      setCurrentPage(response.pagination.page);
      setTotalPages(response.pagination.total_pages);
      setHasMore(response.pagination.page < response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
      setLoadingMore(false);
    }
  }, [searchTerm, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const [tasksRes, clientsRes, projectsRes] = await Promise.all([
          get_tasks({ page: 1, page_size: 10, sort_by: 'assigned_at', order: 'desc' }),
          get_clients(),
          get_projects({ page: 1, page_size: 100 }),
        ]);
        setTasks(tasksRes.items);
        setCurrentPage(tasksRes.pagination.page);
        setTotalPages(tasksRes.pagination.total_pages);
        setHasMore(tasksRes.pagination.page < tasksRes.pagination.total_pages);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchTasks(1, false);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchTerm, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder, fetchTasks]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !isLoading) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );
    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [hasMore, loadingMore, isLoading, currentPage]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  const handleFilterChange = (filterType: 'client' | 'project' | 'taskType', value: string | string[] | null) => {
    if (filterType === 'client') {
      setClientFilter(value as string | null);
    } else if (filterType === 'project') {
      setProjectFilter(value as string | null);
    } else if (filterType === 'taskType') {
      setTaskTypeFilter(value as string[]);
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !loadingMore) {
      fetchTasks(currentPage + 1, true);
    }
  };

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/tasks/${task.id}`);
  };

  const handleTaskTypeToggle = (type: string) => {
    setTaskTypeFilter(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      }
      return [...prev, type];
    });
  };

  const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)', paddingTop: 'calc(var(--topbar-height) + var(--space-6))' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-accent)' }}>Worklist</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-primary)', marginTop: 'var(--space-1)' }}>
            Manage your pending tasks and assignments
          </p>
        </div>
        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          padding: 'var(--space-4)',
          background: 'var(--color-secondary)',
          borderRadius: '8px',
          border: '1px solid var(--color-border)'
        }}>
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1 1 200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '0.875rem',
              outline: 'none',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value || null)}
            style={{
              flex: '0 1 180px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '0.875rem',
              outline: 'none',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer'
            }}
          >
            <option value="">All Clients</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={projectFilter || ''}
            onChange={(e) => handleFilterChange('project', e.target.value || null)}
            style={{
              flex: '0 1 180px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '0.875rem',
              outline: 'none',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer'
            }}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>Task Type:</span>
            {['Review', 'Approve', 'Input Required'].map(type => (
              <label key={type} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-1)',
                fontSize: '0.75rem',
                color: 'var(--color-accent)',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={taskTypeFilter.includes(type)}
                  onChange={() => handleTaskTypeToggle(type)}
                  style={{ cursor: 'pointer' }}
                />
                {type}
              </label>
            ))}
          </div>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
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
              onClick={() => fetchTasks(1, false)}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: '#DC2626',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.75rem'
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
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
        )}
        {!isLoading && !hasFilters && tasks.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No tasks pending</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              You're all caught up! New tasks will appear here when assigned.
            </p>
          </div>
        )}
        {!isLoading && hasFilters && tasks.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No matching tasks found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters to find what you're looking for.
            </p>
          </div>
        )}
        {!isLoading && tasks.length > 0 && (
          <div className="data-table-wrapper" style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              background: 'var(--color-secondary)',
              borderRadius: '8px',
              overflow: 'hidden',
              border: '1px solid var(--color-border)'
            }}>
              <thead>
                <tr style={{ background: 'var(--color-light)' }}>
                  {[
                    { key: 'client_name', label: 'Client' },
                    { key: 'project_name', label: 'Project' },
                    { key: 'step_name', label: 'Step' },
                    { key: 'task_type', label: 'Task Type' },
                    { key: 'status', label: 'Status' }
                  ].map(col => (
                    <th
                      key={col.key}
                      onClick={() => sortableColumns.includes(col.key) && handleSort(col.key)}
                      style={{
                        padding: 'var(--space-3) var(--space-4)',
                        textAlign: 'left',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--color-accent)',
                        borderBottom: '1px solid var(--color-border)',
                        cursor: sortableColumns.includes(col.key) ? 'pointer' : 'default',
                        whiteSpace: 'nowrap',
                        userSelect: 'none'
                      }}
                    >
                      {col.label}
                      {sortableColumns.includes(col.key) && sortBy === col.key && (
                        <span style={{ marginLeft: 'var(--space-1)' }}>
                          {sortOrder === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr
                    key={task.id}
                    onClick={() => handleRowClick(task)}
                    style={{
                      cursor: 'pointer',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-light)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{
                      padding: 'var(--space-3) var(--space-4)',
                      fontSize: '0.875rem',
                      color: 'var(--color-accent)',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      {task.client_name}
                    </td>
                    <td style={{
                      padding: 'var(--space-3) var(--space-4)',
                      fontSize: '0.875rem',
                      color: 'var(--color-accent)',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      {task.project_name}
                    </td>
                    <td style={{
                      padding: 'var(--space-3) var(--space-4)',
                      fontSize: '0.875rem',
                      color: 'var(--color-accent)',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      {task.step_name}
                    </td>
                    <td style={{
                      padding: 'var(--space-3) var(--space-4)',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      <span style={{
                        display: 'inline-block',
                        padding: 'var(--space-1) var(--space-2)',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        color: 'white',
                        background: TASK_TYPE_BADGE_COLORS[task.task_type] || 'var(--color-primary)'
                      }}>
                        {task.task_type}
                      </span>
                    </td>
                    <td style={{
                      padding: 'var(--space-3) var(--space-4)',
                      borderBottom: '1px solid var(--color-border)'
                    }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatusToggle(task);
                        }}
                        disabled={updatingTaskId === task.id}
                        style={{
                          display: 'inline-block',
                          padding: 'var(--space-1) var(--space-2)',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          color: 'white',
                          background: STATUS_BADGE_COLORS[task.status] || 'var(--color-primary)',
                          border: 'none',
                          cursor: updatingTaskId === task.id ? 'wait' : 'pointer',
                          opacity: updatingTaskId === task.id ? 0.7 : 1,
                          transition: 'opacity 0.15s'
                        }}
                      >
                        {updatingTaskId === task.id ? 'Updating...' : task.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div ref={sentinelRef} style={{ height: '1px' }} />
            {loadingMore && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                padding: 'var(--space-4)',
                color: 'var(--color-primary)',
                fontSize: '0.875rem'
              }}>
                Loading more...
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}