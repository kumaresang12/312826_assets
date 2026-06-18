import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskListParams, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const hasFilters = search !== '' || clientFilter !== null || projectFilter !== null || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page: number = 1, append: boolean = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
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
      const response = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...response.items]);
      } else {
        setTasks(response.items);
      }
      setTotalPages(response.pagination.total_pages);
      setCurrentPage(response.pagination.page);
      setHasMore(response.pagination.page < response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [search, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  useEffect(() => {
    const loadInitialData = async () => {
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
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    fetchTasks(1, false);
  }, [fetchTasks]);

  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (type: 'client' | 'project' | 'taskType', value: string | string[] | null) => {
    if (type === 'client') {
      setClientFilter(value as string | null);
    } else if (type === 'project') {
      setProjectFilter(value as string | null);
    } else if (type === 'taskType') {
      setTaskTypeFilter(value as string[]);
    }
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || isLoadingMore || !hasMore) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    if (scrollHeight - scrollTop - clientHeight < 100) {
      fetchTasks(currentPage + 1, true);
    }
  }, [currentPage, fetchTasks, hasMore, isLoadingMore]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  const handleTaskTypeToggle = (type: string) => {
    setTaskTypeFilter(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      }
      return [...prev, type];
    });
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client' },
    { key: 'project_name', header: 'Project' },
    { key: 'step_name', header: 'Step' },
    {
      key: 'task_type',
      header: 'Task Type',
      render: (value) => {
        const colors: Record<string, string> = {
          'Review': '#3B82F6',
          'Approve': '#10B981',
          'Input Required': '#F59E0B'
        };
        const color = colors[value as string] || 'var(--color-primary)';
        return (
          <span style={{
            display: 'inline-block',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: `${color}20`,
            color: color,
            fontSize: 'var(--font-size-sm)',
            fontWeight: 'var(--font-weight-medium)'
          }}>
            {value as string}
          </span>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => {
        const isCompleted = value === 'Completed';
        const isUpdating = updatingTaskId === row.id;
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleStatusToggle(row);
            }}
            disabled={isUpdating}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              padding: 'var(--space-1) var(--space-2)',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              cursor: isUpdating ? 'wait' : 'pointer',
              backgroundColor: isCompleted ? '#10B98120' : '#6B728020',
              color: isCompleted ? '#10B981' : '#6B7280',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              transition: 'all 0.2s ease'
            }}
          >
            {isUpdating ? 'Updating...' : (value as string)}
          </button>
        );
      }
    }
  ];

  const handleRowClick = (row: TaskResponse) => {
    navigate(`/tasks/${row.id}`);
  };

  const handleRetry = () => {
    setError(null);
    fetchTasks(1, false);
  };

  return (
    <Layout>
      <div className="page-content" ref={scrollContainerRef} style={{ padding: 'var(--space-6)', overflowY: 'auto', height: 'calc(100vh - var(--topbar-height))' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-accent)',
            margin: 0
          }}>
            Worklist
          </h1>
        </div>
        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          alignItems: 'center'
        }}>
          <input
            type="text"
            placeholder="Search tasks..."
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              fontSize: 'var(--font-size-md)',
              minWidth: '200px',
              outline: 'none',
              backgroundColor: 'var(--color-secondary)',
              color: 'var(--color-accent)'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value || null)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              fontSize: 'var(--font-size-md)',
              minWidth: '150px',
              outline: 'none',
              backgroundColor: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer'
            }}
          >
            <option value="">All Clients</option>
            {clients.map(client => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </select>
          <select
            value={projectFilter || ''}
            onChange={(e) => handleFilterChange('project', e.target.value || null)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              fontSize: 'var(--font-size-md)',
              minWidth: '150px',
              outline: 'none',
              backgroundColor: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer'
            }}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>Task Type:</span>
            {TASK_TYPE_OPTIONS.map(type => (
              <label key={type} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-1)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-accent)'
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
          <div className="error-state" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: 'var(--radius-sm)',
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
                padding: 'var(--space-1) var(--space-3)',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                backgroundColor: '#DC2626',
                color: 'var(--color-secondary)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)'
              }}
            >
              Retry
            </button>
          </div>
        )}
        <div className="data-table-wrapper">
          {isLoading && !isLoadingMore ? (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          ) : !isLoading && tasks.length === 0 && !hasFilters ? (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-primary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No tasks pending</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                You have no pending tasks at the moment.
              </p>
            </div>
          ) : !isLoading && tasks.length === 0 && hasFilters ? (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-primary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No matching tasks found</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Try adjusting your filters to find what you're looking for.
              </p>
            </div>
          ) : (
            <>
              <DataTable<TaskResponse>
                columns={columns}
                data={tasks}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
                onRowClick={handleRowClick}
              />
              {isLoadingMore && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  padding: 'var(--space-4)',
                  color: 'var(--color-primary)'
                }}>
                  Loading more...
                </div>
              )}
              {!hasMore && tasks.length > 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: 'var(--space-4)',
                  color: 'var(--color-primary)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  End of list
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <style>{`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </Layout>
  );
}