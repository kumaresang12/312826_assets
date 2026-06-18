import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskListParams, TaskStatus } from '../types';

const TASK_TYPE_FILTER_OPTIONS = ['Review', 'Approve', 'Input Required'] as const;

const BADGE_COLORS: Record<string, string> = {
  'Review': '#3B82F6',
  'Approve': '#10B981',
  'Input Required': '#F59E0B',
  'Mark as completed': '#6B7280',
  'Completed': '#10B981',
};

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const hasFilters = searchTerm || clientFilter || projectFilter || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page: number, append = false) => {
    if (!append) setIsLoading(true);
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
      setCurrentPage(page);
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
        const [clientsRes, projectsRes] = await Promise.all([
          get_clients(),
          get_projects({ page_size: 50 }),
        ]);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        console.error('Failed to load filter data:', e);
      }
      fetchTasks(1);
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    fetchTasks(1);
  }, [clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      fetchTasks(1);
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (type: 'client' | 'project', value: string) => {
    if (type === 'client') {
      setClientFilter(value || null);
    } else {
      setProjectFilter(value || null);
    }
  };

  const handleTaskTypeToggle = (taskType: string) => {
    setTaskTypeFilter(prev => 
      prev.includes(taskType) 
        ? prev.filter(t => t !== taskType)
        : [...prev, taskType]
    );
  };

  const handleSort = (field: string, order: 'asc' | 'desc') => {
    setSortBy(field);
    setSortOrder(order);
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

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    if (scrollHeight - scrollTop - clientHeight < 100 && hasMore && !isLoading) {
      handleLoadMore();
    }
  };

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/projects/${task.project_id}`);
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'client_name', header: 'Client' },
    { key: 'project_name', header: 'Project' },
    { key: 'step_name', header: 'Step' },
    {
      key: 'task_type',
      header: 'Task Type',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: BADGE_COLORS[value as string] || 'var(--color-muted)',
            color: 'var(--color-secondary)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
          }}
        >
          {value as string}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleStatusToggle(row);
          }}
          disabled={updatingTaskId === row.id}
          style={{
            display: 'inline-block',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: BADGE_COLORS[value as string] || 'var(--color-muted)',
            color: 'var(--color-secondary)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            border: 'none',
            cursor: updatingTaskId === row.id ? 'wait' : 'pointer',
            opacity: updatingTaskId === row.id ? 0.7 : 1,
          }}
        >
          {updatingTaskId === row.id ? 'Updating...' : (value as string)}
        </button>
      ),
    },
  ];

  const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];

  return (
    <Layout>
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        style={{
          padding: 'var(--space-6)',
          paddingTop: 'calc(72px + var(--space-6))',
          height: '100%',
          overflowY: 'auto',
        }}
      >
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 600,
            color: 'var(--color-accent)',
          }}>
            Worklist
          </h1>
          <p style={{
            fontSize: 'var(--font-size-md)',
            color: 'var(--color-primary)',
            marginTop: 'var(--space-1)',
          }}>
            Tasks assigned to you that require action
          </p>
        </div>

        <div
          className="filter-bar"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-4)',
            alignItems: 'flex-end',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
                color: 'var(--color-primary)',
              }}
            >
              Search
            </label>
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                minWidth: '200px',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
                color: 'var(--color-primary)',
              }}
            >
              Client
            </label>
            <select
              value={clientFilter || ''}
              onChange={(e) => handleFilterChange('client', e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                minWidth: '150px',
                background: 'var(--color-secondary)',
                cursor: 'pointer',
              }}
            >
              <option value="">All Clients</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
                color: 'var(--color-primary)',
              }}
            >
              Project
            </label>
            <select
              value={projectFilter || ''}
              onChange={(e) => handleFilterChange('project', e.target.value)}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-md)',
                minWidth: '150px',
                background: 'var(--color-secondary)',
                cursor: 'pointer',
              }}
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <label
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 500,
                color: 'var(--color-primary)',
              }}
            >
              Task Type
            </label>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              {TASK_TYPE_FILTER_OPTIONS.map((type) => (
                <label
                  key={type}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    cursor: 'pointer',
                    fontSize: 'var(--font-size-md)',
                    color: 'var(--color-accent)',
                  }}
                >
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
        </div>

        {error && (
          <div
            className="error-state"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 'var(--radius-sm)',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>{error}</span>
            <button
              onClick={() => fetchTasks(1)}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: '#DC2626',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontSize: 'var(--font-size-sm)',
              }}
            >
              Retry
            </button>
          </div>
        )}

        <div className="data-table-wrapper">
          {isLoading && tasks.length === 0 ? (
            <div
              className="skeleton-container"
              style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton-row"
                  style={{
                    height: '48px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'skeleton-pulse 1.5s infinite',
                  }}
                />
              ))}
            </div>
          ) : !isLoading && tasks.length === 0 ? (
            <div
              className="empty-state"
              style={{
                textAlign: 'center',
                padding: 'var(--space-16) var(--space-4)',
                color: 'var(--color-primary)',
              }}
            >
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>
                {hasFilters ? 'No matching tasks found' : 'No tasks pending'}
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                {hasFilters
                  ? 'Try adjusting your filters to find what you are looking for.'
                  : 'You have no pending tasks at the moment.'}
              </p>
            </div>
          ) : (
            <>
              <DataTable<TaskResponse>
                columns={columns}
                data={tasks}
                sortable={true}
                onSort={(field, order) => {
                  if (sortableColumns.includes(field)) {
                    handleSort(field, order);
                  }
                }}
                onRowClick={handleRowClick}
                loading={false}
                emptyMessage="No tasks found."
              />
              {isLoading && tasks.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: 'var(--space-4)',
                  }}
                >
                  <div className="loading-spinner" />
                </div>
              )}
              {!hasMore && tasks.length > 0 && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: 'var(--space-4)',
                    color: 'var(--color-primary)',
                    fontSize: 'var(--font-size-sm)',
                  }}
                >
                  All tasks loaded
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