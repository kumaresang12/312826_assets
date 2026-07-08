import { useState, useEffect } from 'react';
import { BASE, get_worklist, mark_task_completed } from '../api-client';
import type { WorklistItem, WorklistListParams, PaginationMeta } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatStatus = (status: string) => {
  return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};
export default function WorklistPage() {
  const [items, setItems] = useState<WorklistItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, page_size: 10, total_items: 0, total_pages: 0 });
  const [filters, setFilters] = useState<WorklistListParams>({ page: 1, page_size: 10 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await get_worklist(filters);
        setItems(res.items);
        setPagination(res.pagination);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleSort = (field: string) => {
    const sortField = field === 'client_name' ? 'client_name' : field === 'project_name' ? 'project_name' : field === 'step_name' ? 'step_name' : field === 'status' ? 'status' : 'created_at';
    setFilters(prev => ({
      ...prev,
      sort_by: sortField as WorklistListParams['sort_by'],
      order: prev.sort_by === sortField && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };
  const handleComplete = async (taskId: string) => {
    setCompleting(taskId);
    try {
      await mark_task_completed(taskId);
      setItems(prev => prev.map(item => item.id === taskId ? { ...item, status: 'completed' as const } : item));
      setToast('Task marked as completed');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setCompleting(null);
    }
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const handlePageSizeChange = (size: number) => {
    setFilters(prev => ({ ...prev, page_size: size, page: 1 }));
  };
  const columns: Column<WorklistItem>[] = [
    {
      key: 'client_name',
      header: 'Client',
      sortable: true,
      render: (_, row) => <span className="cell-client">{row.client_name}</span>
    },
    {
      key: 'project_name',
      header: 'Project',
      sortable: true,
      render: (_, row) => <span>{row.project_name}</span>
    },
    {
      key: 'step_name',
      header: 'Step',
      sortable: true,
      render: (_, row) => <span>{row.step_name}</span>
    },
    {
      key: 'task_name',
      header: 'Task',
      sortable: true,
      render: (_, row) => (
        <div className="status-pill">
          <span className={`status-dot ${row.status}`} />
          <span className="status-text">{formatStatus(row.status)}</span>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => {
        if (row.status === 'completed') {
          return (
            <div className="completed-badge">
              <span className="completed-badge-text">Completed</span>
              <img src={`${BASE}/icons/svg-11.svg`} alt="check" className="completed-badge-icon" style={{ width: 13, height: 13 }} />
            </div>
          );
        }
        return (
          <button
            className="mark-completed-btn"
            onClick={() => handleComplete(row.id)}
            disabled={completing === row.id || !row.can_complete}
          >
            {completing === row.id ? 'Completing…' : 'Mark as Completed'}
          </button>
        );
      }
    }
  ];
  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);
  return (
    <div className="worklist-page">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-3.svg`} alt="filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <img src={`${BASE}/icons/svg-1.svg`} alt="list" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
          >
            <img src={`${BASE}/icons/svg-2.svg`} alt="grid" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      {error ? (
        <div className="error-state">{error}</div>
      ) : (
        <>
          <DataTable<WorklistItem>
            data={items}
            columns={columns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            loading={loading}
          />
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {startItem}–{endItem} of {pagination.total_items} results
              </span>
              <div className="page-size-selector">
                <span className="pagination-text">Results per page</span>
                <select
                  className="page-size-select"
                  value={pagination.page_size}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
              >
                <img src={`${BASE}/icons/svg-19.svg`} alt="prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 3) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${pagination.page === p ? 'active' : ''}`}
                  onClick={() => handlePageChange(p)}
                >
                  <span className="pagination-btn-text">{p}</span>
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.total_pages}
              >
                <img src={`${BASE}/icons/svg-20.svg`} alt="next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      )}
      <div className="page-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}