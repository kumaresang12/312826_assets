import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Task, TaskListParams, TaskListResponse, TaskType, TaskStatus } from '../types';
import { get_tasks, update_task_status } from '../api-client';
import DataTable from '../components/DataTable';
import FilterPanel from '../components/FilterPanel';
import type { Column } from '../components/DataTable';

function WorklistPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<TaskListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ sort_by: 'assigned_at', order: 'desc', page: 1, page_size: 10 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [updatingTask, setUpdatingTask] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const result = await get_tasks(params);
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
    const interval = setInterval(() => {
      loadData(filters);
    }, 60000);
    return () => clearInterval(interval);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 500);
    setDebounce(timer);
  };

  const handleSort = (key: keyof Task) => {
    const sortKey = key as TaskListParams['sort_by'];
    setFilters(prev => ({
      ...prev,
      sort_by: sortKey,
      order: prev.sort_by === sortKey && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  const handleStatusToggle = async (task: Task) => {
    setUpdatingTask(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await update_task_status(task.id, { status: newStatus });
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
        };
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpdatingTask(null);
    }
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setFilters(prev => ({ ...prev, page_size: pageSize, page: 1 }));
  };

  const handleFilterApply = (appliedFilters: {
    client_name?: string[];
    project_name?: string[];
    task_type?: TaskType[];
    status?: TaskStatus;
  }) => {
    setFilters(prev => ({
      ...prev,
      ...appliedFilters,
      page: 1
    }));
  };

  const activeFilterCount = 
    (filters.client_name?.length || 0) + 
    (filters.project_name?.length || 0) + 
    (filters.task_type?.length || 0) + 
    (filters.status ? 1 : 0);

  const columns: Column<Task>[] = [
    { key: 'client_name', header: 'Client', sortable: true },
    { key: 'project_name', header: 'Project', sortable: true },
    { key: 'step_name', header: 'Step', sortable: true },
    {
      key: 'task_type',
      header: 'Task',
      sortable: true,
      render: (value) => {
        const type = String(value);
        const dotClass = type === 'Review' ? 'review' : type === 'Approval' ? 'approval' : 'input-required';
        return (
          <div className="worklist-task-type">
            <div className={`worklist-task-type-dot ${dotClass}`}></div>
            <span>{type}</span>
          </div>
        );
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => {
        const status = String(value);
        const isUpdating = updatingTask === row.id;
        return (
          <button className={`worklist-status-btn ${status}`} onClick={() => handleStatusToggle(row)} disabled={isUpdating}>
            {status === 'completed' ? (
              <>
                <span>Completed</span>
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                  <path d="M2 7l3 3 6-6" stroke="currentColor" strokeWidth="1"/>
                </svg>
              </>
            ) : (
              <span>{isUpdating ? 'Updating…' : 'Mark as Completed'}</span>
            )}
          </button>
        );
      }
    }
  ];

  if (loading && !data) {
    return <div className="worklist-page"><div className="worklist-loading">Loading tasks…</div></div>;
  }

  if (error) {
    return (
      <div className="worklist-page">
        <div className="worklist-error">
          <p className="worklist-error-text">{error}</p>
          <button className="worklist-error-btn" onClick={() => loadData(filters)}>Retry</button>
        </div>
      </div>
    );
  }

  const pagination = data?.pagination;
  const items = data?.items || [];

  return (
    <div className="worklist-page">
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="worklist-toolbar">
        <div className="worklist-search-wrap">
          <svg className="worklist-search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1"/>
            <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1"/>
          </svg>
          <input type="text" className="worklist-search" placeholder="Search clients, projects or steps..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <button className={`worklist-filter-btn ${activeFilterCount > 0 ? 'active' : ''}`} onClick={() => setIsFilterOpen(true)} aria-label="Filter">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M3 6h12M5 10h8M7 14h4" stroke={activeFilterCount > 0 ? '#1B203C' : '#75787A'} strokeWidth="1"/>
          </svg>
          {activeFilterCount > 0 && <span className="worklist-filter-badge">{activeFilterCount}</span>}
        </button>
        <div className="worklist-view-toggle">
          <button className="worklist-view-toggle-btn active" onClick={() => navigate('/worklist')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 8h12M2 12h12M2 4h12" stroke="#1B203C" strokeWidth="1"/>
            </svg>
          </button>
          <div className="worklist-view-toggle-divider"></div>
          <button className="worklist-view-toggle-btn" onClick={() => navigate('/worklist-grouped')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="11" width="4" height="4" stroke="#75787A" strokeWidth="1"/>
              <rect x="11" y="11" width="4" height="4" stroke="#75787A" strokeWidth="1"/>
              <rect x="6" y="1" width="4" height="4" stroke="#75787A" strokeWidth="1"/>
              <path d="M3 8v3M8 5v3M13 8v3" stroke="#75787A" strokeWidth="1"/>
            </svg>
          </button>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="worklist-empty">No tasks found</div>
      ) : (
        <>
          <DataTable data={items} columns={columns} onSort={handleSort} sortKey={filters.sort_by as keyof Task} sortOrder={filters.order} />
          {pagination && (
            <div className="worklist-pagination">
              <div className="worklist-pagination-info">
                <span className="worklist-pagination-text">Showing {(pagination.page - 1) * pagination.page_size + 1}–{Math.min(pagination.page * pagination.page_size, pagination.total_items)} of {pagination.total_items} results</span>
                <div className="worklist-pagination-size">
                  <span className="worklist-pagination-text">Results per page</span>
                  <select className="worklist-pagination-size-select" value={pagination.page_size} onChange={(e) => handlePageSizeChange(Number(e.target.value))}>
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                  </select>
                </div>
              </div>
              <div className="worklist-pagination-controls">
                <button className="worklist-pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M10 4l-4 4 4 4" stroke="currentColor" strokeWidth="1"/>
                  </svg>
                </button>
                {Array.from({ length: Math.min(pagination.total_pages, 3) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button key={page} className={`worklist-pagination-btn ${pagination.page === page ? 'active' : ''}`} onClick={() => handlePageChange(page)}>
                      {page}
                    </button>
                  );
                })}
                <button className="worklist-pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.total_pages}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1"/>
                  </svg>
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleFilterApply}
        currentFilters={{
          client_name: filters.client_name,
          project_name: filters.project_name,
          task_type: filters.task_type,
          status: filters.status
        }}
      />
    </div>
  );
}

export default WorklistPage;