import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_tasks, get_clients, get_projects, update_task_status } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, TaskStatus } from '../types';
import { TASK_TYPE_OPTIONS } from '../types';
import './WorklistPage.css';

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
  const [sortBy, setSortBy] = useState('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const hasFilters = searchTerm !== '' || clientFilter !== null || projectFilter !== null || taskTypeFilter.length > 0;

  const fetchTasks = useCallback(async (page = 1, append = false) => {
    if (page === 1) {
      setIsLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: 20,
        sort_by: sortBy as 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at',
        order: sortOrder
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (projectFilter) params.project_id = projectFilter;
      if (taskTypeFilter.length === 1) {
        params.task_type = taskTypeFilter[0] as 'Review' | 'Approve' | 'Input Required';
      }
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
      setCurrentPage(page);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [searchTerm, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder]);

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const [tasksRes, clientsRes, projectsRes] = await Promise.all([
          get_tasks({ sort_by: 'assigned_at', order: 'desc', page: 1, page_size: 20 }),
          get_clients({ page_size: 100 }),
          get_projects({ page_size: 100 })
        ]);
        setTasks(tasksRes.items);
        setTotalPages(tasksRes.pagination.total_pages);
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
  }, [searchTerm, clientFilter, projectFilter, taskTypeFilter, sortBy, sortOrder, fetchTasks]);

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading && !isLoadingMore && currentPage < totalPages) {
          fetchTasks(currentPage + 1, true);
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
  }, [currentPage, totalPages, isLoading, isLoadingMore, fetchTasks]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  const handleFilterChange = (type: 'client' | 'project', value: string) => {
    if (type === 'client') {
      setClientFilter(value || null);
    } else {
      setProjectFilter(value || null);
    }
  };

  const handleTaskTypeChange = (taskType: string) => {
    setTaskTypeFilter(prev => 
      prev.includes(taskType) 
        ? prev.filter(t => t !== taskType)
        : [...prev, taskType]
    );
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleStatusToggle = async (task: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setUpdatingTaskId(task.id);
    const newStatus: TaskStatus = task.status === 'Completed' ? 'Mark as completed' : 'Completed';
    try {
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (err) {
      setError((err as Error).message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleRowClick = (task: TaskResponse) => {
    navigate(`/tasks/${task.id}`);
  };

  const handleRetry = () => {
    fetchTasks(1, false);
  };

  const getBadgeStyle = (type: 'task_type' | 'status', value: string) => {
    const colors: Record<string, string> = {
      'Review': '#3B82F6',
      'Approve': '#10B981',
      'Input Required': '#F59E0B',
      'Mark as completed': '#6B7280',
      'Completed': '#10B981'
    };
    const bgColor = colors[value] || '#6B7280';
    return {
      backgroundColor: `${bgColor}20`,
      color: bgColor,
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: 'var(--radius-sm)',
      fontSize: 'var(--font-size-sm)',
      fontWeight: 500,
      cursor: type === 'status' ? 'pointer' : 'default',
      display: 'inline-block'
    };
  };

  const sortableColumns = ['client_name', 'project_name', 'step_name', 'task_type'];

  return (
    <Layout>
      <div className="worklist-page">
        <div className="page-header">
          <h1 className="page-title">Worklist</h1>
          <p className="page-subtitle">Manage your pending tasks and assignments</p>
        </div>

        <div className="filter-bar">
          <div className="search-input-wrap">
            <input
              type="text"
              className="search-input"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              className="filter-select"
              value={clientFilter || ''}
              onChange={(e) => handleFilterChange('client', e.target.value)}
            >
              <option value="">All Clients</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              className="filter-select"
              value={projectFilter || ''}
              onChange={(e) => handleFilterChange('project', e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div className="task-type-filters">
              {TASK_TYPE_OPTIONS.map(type => (
                <label key={type} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={taskTypeFilter.includes(type)}
                    onChange={() => handleTaskTypeChange(type)}
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button className="retry-btn" onClick={handleRetry}>Retry</button>
          </div>
        )}

        <div className="data-table-wrapper">
          {isLoading && (
            <div className="skeleton-container">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" />
              ))}
            </div>
          )}

          {!isLoading && tasks.length === 0 && !error && (
            <div className="empty-state">
              <p className="empty-title">
                {hasFilters ? 'No matching tasks found' : 'No tasks pending'}
              </p>
              <p className="empty-subtitle">
                {hasFilters 
                  ? 'Try adjusting your filters to find what you\'re looking for.'
                  : 'You\'re all caught up! Check back later for new tasks.'}
              </p>
            </div>
          )}

          {!isLoading && tasks.length > 0 && (
            <>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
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
                          className={sortableColumns.includes(col.key) ? 'sortable' : ''}
                        >
                          {col.label}
                          {sortBy === col.key && (
                            <span className="sort-indicator">{sortOrder === 'asc' ? ' ↑' : ' ↓'}</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map(task => (
                      <tr key={task.id} onClick={() => handleRowClick(task)}>
                        <td>{task.client_name}</td>
                        <td>{task.project_name}</td>
                        <td>{task.step_name}</td>
                        <td>
                          <span style={getBadgeStyle('task_type', task.task_type)}>
                            {task.task_type}
                          </span>
                        </td>
                        <td>
                          <button
                            className="status-badge-btn"
                            style={getBadgeStyle('status', task.status)}
                            onClick={(e) => handleStatusToggle(task, e)}
                            disabled={updatingTaskId === task.id}
                          >
                            {updatingTaskId === task.id ? 'Updating...' : task.status}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {currentPage < totalPages && (
                <div ref={loadMoreRef} className="load-more-trigger">
                  {isLoadingMore && (
                    <div className="loading-more">Loading more tasks...</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}