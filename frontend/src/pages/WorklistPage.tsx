import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskType, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTasks = useCallback(async (page: number, append: boolean = false) => {
    if (!append) setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: 10,
        sort_by: sortBy,
        order: sortOrder,
      };
      if (search) params.search = search;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0] as TaskType;
      const res = await get_tasks(params);
      if (append) {
        setTasks(prev => [...prev, ...res.items]);
      } else {
        setTasks(res.items);
      }
      setTotalPages(res.pagination.total_pages);
      setHasMore(page < res.pagination.total_pages);
      setCurrentPage(page);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [search, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [tasksRes, clientsRes, projectsRes] = await Promise.all([
        get_tasks({ page: 1, page_size: 10, sort_by: sortBy, order: sortOrder }),
        get_clients({ page_size: 50 }),
        get_projects({ page_size: 50 }),
      ]);
      setTasks(tasksRes.items);
      setTotalPages(tasksRes.pagination.total_pages);
      setHasMore(1 < tasksRes.pagination.total_pages);
      setCurrentPage(1);
      setClients(clientsRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [sortBy, sortOrder]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchTasks(1, false);
    }, 300);
  };

  const handleFilterChange = (type: 'client' | 'project', value: string | null) => {
    if (type === 'client') {
      setClientFilter(value);
    } else {
      setProjectFilter(value);
    }
  };

  useEffect(() => {
    if (!isLoading) {
      fetchTasks(1, false);
    }
  }, [clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !isLoading) {
      fetchTasks(currentPage + 1, true);
    }
  };

  const handleRetry = () => {
    loadInitialData();
  };

  const handleTaskTypeChange = (type: string) => {
    setTaskTypeFilter(prev => {
      if (prev.includes(type)) {
        return prev.filter(t => t !== type);
      }
      return [...prev, type];
    });
  };

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/tasks/${task.id}`);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );
    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }
    return () => observer.disconnect();
  }, [hasMore, isLoading, currentPage]);

  const hasActiveFilters = search || clientFilter || projectFilter || taskTypeFilter.length > 0;

  const getBadgeStyle = (type: 'task_type' | 'status', value: string): React.CSSProperties => {
    const colors: Record<string, string> = {
      'Review': '#3B82F6',
      'Approve': '#10B981',
      'Input Required': '#F59E0B',
      'Mark as completed': '#6B7280',
      'Completed': '#10B981',
    };
    const bg = colors[value] || 'var(--color-muted)';
    return {
      display: 'inline-block',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: 500,
      color: '#FFFFFF',
      background: bg,
      whiteSpace: 'nowrap',
    };
  };

  const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-accent)' }}>Worklist</h1>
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
            justifyContent: 'space-between',
          }}>
            <span>Unable to load tasks. Please try again.</span>
            <button onClick={handleRetry} style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--color-accent)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 500,
            }}>Retry</button>
          </div>
        )}
        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          alignItems: 'flex-start',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)' }}>Search</label>
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                width: '200px',
                outline: 'none',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)' }}>Client</label>
            <select
              value={clientFilter || ''}
              onChange={(e) => handleFilterChange('client', e.target.value || null)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                width: '180px',
                background: 'var(--color-secondary)',
                cursor: 'pointer',
              }}
            >
              <option value="">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)' }}>Project</label>
            <select
              value={projectFilter || ''}
              onChange={(e) => handleFilterChange('project', e.target.value || null)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                fontSize: '14px',
                width: '180px',
                background: 'var(--color-secondary)',
                cursor: 'pointer',
              }}
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-primary)' }}>Task Type</label>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              {TASK_TYPE_OPTIONS.map(type => (
                <label key={type} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', fontSize: '14px', color: 'var(--color-accent)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={taskTypeFilter.includes(type)}
                    onChange={() => handleTaskTypeChange(type)}
                    style={{ cursor: 'pointer' }}
                  />
                  {type}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="data-table-wrapper" style={{
          background: 'var(--color-secondary)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          {isLoading && tasks.length === 0 && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: 'var(--space-4)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 1.5s infinite',
                }} />
              ))}
            </div>
          )}
          {!isLoading && tasks.length === 0 && !error && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>
                {hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
                {hasActiveFilters ? 'Try adjusting your filters to find tasks.' : 'You have no tasks assigned at this time.'}
              </p>
            </div>
          )}
          {tasks.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--color-light)' }}>
                    {[
                      { key: 'client_name', label: 'Client' },
                      { key: 'project_name', label: 'Project' },
                      { key: 'step_name', label: 'Step' },
                      { key: 'task_type', label: 'Task Type' },
                      { key: 'status', label: 'Status' },
                    ].map(col => (
                      <th
                        key={col.key}
                        onClick={() => sortableColumns.includes(col.key) ? handleSort(col.key) : undefined}
                        style={{
                          textAlign: 'left',
                          padding: 'var(--space-3) var(--space-4)',
                          borderBottom: '1px solid var(--color-border)',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-primary)',
                          cursor: sortableColumns.includes(col.key) ? 'pointer' : 'default',
                          userSelect: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {col.label}
                        {sortableColumns.includes(col.key) && sortBy === col.key && (
                          <span style={{ marginLeft: 'var(--space-1)' }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => (
                    <tr
                      key={task.id}
                      className="task-row"
                      onClick={() => handleRowClick(task)}
                      style={{
                        cursor: 'pointer',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.02)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', fontSize: '14px', color: 'var(--color-accent)' }}>
                        {task.client_name}
                      </td>
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', fontSize: '14px', color: 'var(--color-accent)' }}>
                        {task.project_name}
                      </td>
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', fontSize: '14px', color: 'var(--color-accent)' }}>
                        {task.step_name}
                      </td>
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)' }}>
                        <span className="status-badge" style={getBadgeStyle('task_type', task.task_type)}>
                          {task.task_type}
                        </span>
                      </td>
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusToggle(task);
                          }}
                          disabled={updatingTaskId === task.id}
                          style={{
                            ...getBadgeStyle('status', task.status),
                            border: 'none',
                            cursor: updatingTaskId === task.id ? 'not-allowed' : 'pointer',
                            opacity: updatingTaskId === task.id ? 0.6 : 1,
                          }}
                        >
                          {updatingTaskId === task.id ? 'Updating...' : task.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {hasMore && tasks.length > 0 && (
            <div
              ref={loadMoreRef}
              style={{
                padding: 'var(--space-4)',
                textAlign: 'center',
                color: 'var(--color-primary)',
                fontSize: '14px',
              }}
            >
              {isLoading ? 'Loading more...' : 'Scroll for more'}
            </div>
          )}
        </div>
        {totalPages > 0 && (
          <div style={{
            marginTop: 'var(--space-4)',
            fontSize: '12px',
            color: 'var(--color-primary)',
            textAlign: 'right',
          }}>
            Page {currentPage} of {totalPages}
          </div>
        )}
      </div>
    </Layout>
  );
}