import { useState, useEffect, useCallback, useRef } from 'react';
import Layout from '../components/Layout';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskListParams, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTasks = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    try {
      const params: TaskListParams = {
        page: pageNum,
        page_size: 10,
        sort_by: sortBy as TaskListParams['sort_by'],
        order: sortOrder
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter) params.task_type = taskTypeFilter as TaskListParams['task_type'];
      const response = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...response.items]);
      } else {
        setTasks(response.items);
      }
      setTotalPages(response.pagination.total_pages);
      setPage(pageNum);
      if (searchTerm || clientFilter || projectFilter || taskTypeFilter) {
        setHasSearched(true);
      }
    } catch (e) {
      setError('Unable to load tasks. Please try again.');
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
          get_clients({ page_size: 50 }),
          get_projects({ page_size: 50 })
        ]);
        setTasks(tasksRes.items);
        setTotalPages(tasksRes.pagination.total_pages);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        setError('Unable to load tasks. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      fetchTasks(1, false);
    }, 300);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchTerm, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  const handleFilterChange = (filterType: 'client' | 'project' | 'taskType', value: string) => {
    if (filterType === 'client') {
      setClientFilter(value || null);
    } else if (filterType === 'project') {
      setProjectFilter(value || null);
    } else if (filterType === 'taskType') {
      setTaskTypeFilter(value || null);
    }
  };

  const handleSort = (column: string) => {
    const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];
    if (!sortableColumns.includes(column)) return;
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Mark as completed' ? 'Completed' : 'Mark as completed';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError('Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleInfiniteScroll = useCallback(() => {
    if (loadingMore || page >= totalPages) return;
    fetchTasks(page + 1, true);
  }, [loadingMore, page, totalPages, fetchTasks]);

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading && !loadingMore && page < totalPages) {
          handleInfiniteScroll();
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleInfiniteScroll, isLoading, loadingMore, page, totalPages]);

  const handleRetry = () => {
    fetchTasks(1, false);
  };

  const getBadgeStyle = (type: 'taskType' | 'status', value: string): React.CSSProperties => {
    const colors: Record<string, string> = {
      'Review': '#3B82F6',
      'Approve': '#10B981',
      'Input Required': '#F59E0B',
      'Mark as completed': '#6B7280',
      'Completed': '#10B981'
    };
    const bgColor = colors[value] || '#6B7280';
    return {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: 'var(--radius-sm)',
      backgroundColor: `${bgColor}20`,
      color: bgColor,
      fontSize: 'var(--font-size-sm)',
      fontWeight: 'var(--font-weight-medium)',
      cursor: type === 'status' ? 'pointer' : 'default',
      transition: 'opacity 0.2s',
      whiteSpace: 'nowrap'
    };
  };

  const renderContent = () => {
    if (error) {
      return (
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
            onClick={handleRetry}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--color-secondary)',
              border: '1px solid #FCA5A5',
              borderRadius: 'var(--radius-sm)',
              color: '#DC2626',
              cursor: 'pointer',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)'
            }}
          >
            Retry
          </button>
        </div>
      );
    }

    if (isLoading && tasks.length === 0) {
      return (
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
      );
    }

    if (!isLoading && tasks.length === 0) {
      const message = hasSearched ? 'No matching tasks found' : 'No tasks pending';
      return (
        <div className="empty-state" style={{
          textAlign: 'center',
          padding: 'var(--space-16) var(--space-4)',
          color: 'var(--color-text-secondary)'
        }}>
          <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>{message}</p>
          <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-gray)' }}>
            {hasSearched ? 'Try adjusting your filters to find tasks.' : 'You have no pending tasks at this time.'}
          </p>
        </div>
      );
    }

    return (
      <>
        <div className="data-table-wrapper" style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: 'var(--font-size-md)'
          }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                {[
                  { key: 'client_name', label: 'Client' },
                  { key: 'project_name', label: 'Project' },
                  { key: 'step_name', label: 'Step' },
                  { key: 'task_type', label: 'Task Type' },
                  { key: 'status', label: 'Status' }
                ].map(col => {
                  const isSortable = ['client_name', 'project_name', 'step_name', 'task_type'].includes(col.key);
                  const isActive = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      onClick={() => isSortable && handleSort(col.key)}
                      style={{
                        padding: 'var(--space-3) var(--space-4)',
                        textAlign: 'left',
                        fontWeight: 'var(--font-weight-medium)',
                        color: 'var(--color-primary)',
                        cursor: isSortable ? 'pointer' : 'default',
                        userSelect: 'none',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                        {col.label}
                        {isSortable && isActive && (
                          <span style={{ fontSize: 'var(--font-size-xs)' }}>
                            {sortOrder === 'asc' ? '▲' : '▼'}
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-accent)' }}>
                    {task.client_name}
                  </td>
                  <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-accent)' }}>
                    {task.project_name}
                  </td>
                  <td style={{ padding: 'var(--space-3) var(--space-4)', color: 'var(--color-accent)' }}>
                    {task.step_name}
                  </td>
                  <td style={{ padding: 'var(--space-3) var(--space-4)' }}>
                    <span style={getBadgeStyle('taskType', task.task_type)}>
                      {task.task_type}
                    </span>
                  </td>
                  <td style={{ padding: 'var(--space-3) var(--space-4)' }}>
                    <span
                      className="status-badge"
                      onClick={() => handleStatusToggle(task)}
                      style={{
                        ...getBadgeStyle('status', task.status),
                        opacity: updatingTaskId === task.id ? 0.6 : 1
                      }}
                    >
                      {updatingTaskId === task.id ? 'Updating...' : task.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loadingMore && (
          <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--color-primary)' }}>
            Loading more...
          </div>
        )}
        <div ref={loadMoreRef} style={{ height: '20px' }} />
      </>
    );
  };

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)', maxWidth: '1400px', margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--color-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            Worklist
          </h1>
          <p style={{
            fontSize: 'var(--font-size-md)',
            color: 'var(--color-primary)'
          }}>
            Manage your assigned tasks and track progress
          </p>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-6)',
          padding: 'var(--space-4)',
          background: 'var(--color-light)',
          borderRadius: 'var(--radius-lg)'
        }}>
          <div style={{ flex: '1 1 200px', minWidth: '150px' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-primary)',
              marginBottom: 'var(--space-1)'
            }}>
              Search
            </label>
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)'
              }}
            />
          </div>

          <div style={{ flex: '1 1 180px', minWidth: '140px' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-primary)',
              marginBottom: 'var(--space-1)'
            }}>
              Client
            </label>
            <select
              value={clientFilter || ''}
              onChange={(e) => handleFilterChange('client', e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: 'pointer'
              }}
            >
              <option value="">All Clients</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </div>

          <div style={{ flex: '1 1 180px', minWidth: '140px' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-primary)',
              marginBottom: 'var(--space-1)'
            }}>
              Project
            </label>
            <select
              value={projectFilter || ''}
              onChange={(e) => handleFilterChange('project', e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: 'pointer'
              }}
            >
              <option value="">All Projects</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>

          <div style={{ flex: '1 1 180px', minWidth: '140px' }}>
            <label style={{
              display: 'block',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-primary)',
              marginBottom: 'var(--space-1)'
            }}>
              Task Type
            </label>
            <select
              value={taskTypeFilter || ''}
              onChange={(e) => handleFilterChange('taskType', e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
                cursor: 'pointer'
              }}
            >
              <option value="">All Types</option>
              {TASK_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{
          background: 'var(--color-secondary)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border)',
          overflow: 'hidden'
        }}>
          {renderContent()}
        </div>
      </div>
    </Layout>
  );
}