import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_tasks, get_clients, get_projects, update_task_status, BASE } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasFilters = searchTerm || clientFilter || projectFilter || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page: number, append: boolean = false) => {
    if (!append) setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: 10,
        sort_by: sortBy as 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at',
        order: sortOrder,
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0];

      const response = await get_tasks(params as Parameters<typeof get_tasks>[0]);
      let filteredItems = response.items;
      if (taskTypeFilter.length > 1) {
        filteredItems = response.items.filter(t => taskTypeFilter.includes(t.task_type));
      }
      if (append) {
        setTasks(prev => [...prev, ...filteredItems]);
      } else {
        setTasks(filteredItems);
      }
      setTotalPages(response.pagination.total_pages);
      setHasMore(page < response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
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
        setHasMore(1 < tasksRes.pagination.total_pages);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        setError((e as Error).message || 'Unable to load tasks. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (currentPage === 1) return;
    fetchTasks(currentPage, true);
  }, [currentPage, fetchTasks]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setCurrentPage(1);
      fetchTasks(1, false);
    }, 300);
  };

  const handleFilterChange = (type: 'client' | 'project', value: string | null) => {
    if (type === 'client') {
      setClientFilter(value);
    } else {
      setProjectFilter(value);
    }
    setCurrentPage(1);
    setTimeout(() => fetchTasks(1, false), 0);
  };

  const handleTaskTypeChange = (taskType: string) => {
    setTaskTypeFilter(prev => {
      const newFilter = prev.includes(taskType) 
        ? prev.filter(t => t !== taskType)
        : [...prev, taskType];
      setTimeout(() => {
        setCurrentPage(1);
        fetchTasks(1, false);
      }, 0);
      return newFilter;
    });
  };

  const handleSort = (field: string) => {
    const newOrder = sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setSortOrder(newOrder);
    setCurrentPage(1);
    setTimeout(() => fetchTasks(1, false), 0);
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleLoadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      setCurrentPage(prev => prev + 1);
    }
  }, [isLoading, hasMore]);

  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !isLoading) {
        handleLoadMore();
      }
    }, { threshold: 0.1 });
    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
    return () => observerRef.current?.disconnect();
  }, [handleLoadMore, hasMore, isLoading]);

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/tasks/${task.id}`);
  };

  const handleRetry = () => {
    setCurrentPage(1);
    fetchTasks(1, false);
  };

  const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];

  const getBadgeStyle = (type: 'task_type' | 'status', value: string) => {
    const colors: Record<string, string> = {
      'Review': '#3B82F6',
      'Approve': '#10B981',
      'Input Required': '#F59E0B',
      'Mark as completed': '#6B7280',
      'Completed': '#10B981'
    };
    const bgColor = colors[value] || 'var(--color-primary)';
    return {
      display: 'inline-block',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: 'var(--radius-sm)',
      fontSize: 'var(--font-overline)',
      fontWeight: 500,
      color: '#FFFFFF',
      background: bgColor,
      cursor: type === 'status' ? 'pointer' : 'default'
    };
  };

  return (
    <Layout>
      <header className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/home-6.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="topbar-icon" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-heading-lg)', fontWeight: 600, color: 'var(--color-accent)' }}>
            Worklist
          </h1>
        </div>

        {error && (
          <div className="error-banner" role="alert" style={{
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
                background: 'none',
                border: 'none',
                textDecoration: 'underline',
                cursor: 'pointer',
                color: '#DC2626',
                fontSize: 'var(--font-caption)'
              }}
            >
              Retry
            </button>
          </div>
        )}

        <div className="filter-bar" style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          alignItems: 'flex-start'
        }}>
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              minWidth: '200px',
              outline: 'none'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value || null)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px'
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
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              background: 'var(--color-secondary)',
              cursor: 'pointer',
              minWidth: '150px'
            }}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--font-caption)', color: 'var(--color-primary)' }}>Task Type:</span>
            {TASK_TYPE_OPTIONS.map(type => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={taskTypeFilter.includes(type)}
                  onChange={() => handleTaskTypeChange(type)}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: 'var(--font-caption)', color: 'var(--color-accent)' }}>{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="data-table-wrapper" style={{
          background: 'var(--color-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
          overflow: 'hidden'
        }}>
          {isLoading && tasks.length === 0 ? (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: 'var(--space-4)' }}>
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
          ) : !isLoading && tasks.length === 0 ? (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-primary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>
                {hasFilters ? 'No matching tasks found' : 'No tasks pending'}
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                {hasFilters ? 'Try adjusting your filters.' : 'Check back later for new tasks.'}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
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
                        onClick={() => sortableColumns.includes(col.key) ? handleSort(col.key) : undefined}
                        style={{
                          textAlign: 'left',
                          padding: 'var(--space-3) var(--space-4)',
                          borderBottom: '1px solid var(--color-border)',
                          fontSize: 'var(--font-caption)',
                          fontWeight: 500,
                          color: 'var(--color-primary)',
                          cursor: sortableColumns.includes(col.key) ? 'pointer' : 'default',
                          userSelect: 'none',
                          whiteSpace: 'nowrap'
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
                      className="task-row"
                      onClick={() => handleRowClick(task)}
                      style={{
                        cursor: 'pointer',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-light)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)',
                        fontSize: 'var(--font-caption)',
                        color: 'var(--color-accent)'
                      }}>
                        {task.client_name}
                      </td>
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)',
                        fontSize: 'var(--font-caption)',
                        color: 'var(--color-accent)'
                      }}>
                        {task.project_name}
                      </td>
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)',
                        fontSize: 'var(--font-caption)',
                        color: 'var(--color-accent)'
                      }}>
                        {task.step_name}
                      </td>
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)'
                      }}>
                        <span style={getBadgeStyle('task_type', task.task_type)}>
                          {task.task_type}
                        </span>
                      </td>
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)'
                      }}>
                        <button
                          className="status-badge"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusToggle(task);
                          }}
                          disabled={updatingTaskId === task.id}
                          style={{
                            ...getBadgeStyle('status', task.status),
                            border: 'none',
                            opacity: updatingTaskId === task.id ? 0.6 : 1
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
                fontSize: 'var(--font-caption)'
              }}
            >
              {isLoading ? 'Loading more...' : 'Scroll for more'}
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
}