import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  get_work_items,
  get_work_items_stats,
  create_work_item,
  update_work_item_status,
  delete_work_item,
  get_categories,
} from '../api-client';
import type {
  WorkItemResponse,
  WorkItemCreate,
  WorkItemListParams,
  WorkItemStatsResponse,
  CategoryResponse,
  Status,
  Priority,
  SortBy,
  SortOrder,
} from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, SORT_BY_OPTIONS, SORT_ORDER_OPTIONS } from '../types';
export default function MainPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<WorkItemResponse[]>([]);
  const [stats, setStats] = useState<WorkItemStatsResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 });
  const [filters, setFilters] = useState<WorkItemListParams>({ page: 1, page_size: 20 });
  const [filterOpen, setFilterOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<WorkItemCreate>({
    title: '',
    description: null,
    status: 'pending',
    priority: 'medium',
    due_date: null,
    category_id: null,
  });
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = useCallback(async (params: WorkItemListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [res, statsRes, cats] = await Promise.all([
        get_work_items(params),
        get_work_items_stats(),
        get_categories(),
      ]);
      setItems(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total: res.total });
      setStats(statsRes);
      setCategories(cats);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  const setFilter = (key: keyof WorkItemListParams, val: unknown) => {
    setFilters(prev => ({ ...prev, [key]: val, page: 1 }));
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => setFilter('search', value || undefined), 300);
    setSearchDebounce(timeout);
  };
  const handleStatusFilter = (status: string, checked: boolean) => {
    const current = filters.status || [];
    const updated = checked ? [...current, status] : current.filter(s => s !== status);
    setFilter('status', updated.length > 0 ? updated : undefined);
  };
  const handlePriorityFilter = (priority: string, checked: boolean) => {
    const current = filters.priority || [];
    const updated = checked ? [...current, priority] : current.filter(p => p !== priority);
    setFilter('priority', updated.length > 0 ? updated : undefined);
  };
  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field as SortBy,
      sort_order: prev.sort_by === field && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const clearFilters = () => {
    setFilters({ page: 1, page_size: 20 });
  };
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await create_work_item(form);
      showToast('Work item created');
      setShowModal(false);
      setForm({ title: '', description: null, status: 'pending', priority: 'medium', due_date: null, category_id: null });
      loadData(filters);
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleQuickStatus = async (id: string, status: Status) => {
    setStatusDropdown(null);
    try {
      await update_work_item_status(id, { status });
      setItems(prev => prev.map(item => item.id === id ? { ...item, status } : item));
      showToast('Status updated');
    } catch (err) {
      showToast((err as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(id);
      setItems(prev => prev.filter(item => item.id !== id));
      showToast('Work item deleted');
    } catch (err) {
      showToast((err as Error).message);
    }
  };
  const formatDueDate = (item: WorkItemResponse) => {
    if (!item.due_date) return '—';
    const due = new Date(item.due_date);
    const now = new Date();
    const diffMs = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (item.is_overdue) return `Overdue by ${Math.abs(diffDays)} days`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays > 0 && diffDays <= 7) return `Due in ${diffDays} days`;
    return due.toLocaleDateString();
  };
  const columns: Column<WorkItemResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (_, row) => (
        <span className="truncate" title={row.title}>
          {row.title.length > 40 ? row.title.slice(0, 40) + '…' : row.title}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="status-dropdown">
          <span
            className={`pill pill-${row.status}`}
            onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
            style={{ cursor: 'pointer' }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {STATUS_OPTIONS.map(s => (
                <div
                  key={s}
                  className="status-dropdown-item"
                  onClick={e => { e.stopPropagation(); handleQuickStatus(row.id, s); }}
                >
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
      sortable: false,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, row) => <span className={`pill pill-${row.priority}`}>{row.priority}</span>,
    },
    {
      key: 'category',
      header: 'Category',
      render: (_, row) =>
        row.category ? (
          <span className="category-chip" style={{ background: row.category.color + '20', color: row.category.color }}>
            <span className="category-dot" style={{ background: row.category.color }} />
            {row.category.name}
          </span>
        ) : '—',
      sortable: false,
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (_, row) => (
        <span style={{ color: row.is_overdue ? 'var(--color-danger)' : undefined }}>
          {formatDueDate(row)}
          {row.is_overdue && <span className="pill pill-overdue" style={{ marginLeft: '4px' }}>Overdue</span>}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(v as string).toLocaleDateString(),
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button
          className="btn-icon"
          onClick={e => { e.stopPropagation(); handleDelete(row.id); }}
          title="Delete"
        >
          🗑️
        </button>
      ),
      sortable: false,
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Worklist</h1>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Items</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-pending)' }}>{stats.by_status.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-in-progress)' }}>{stats.by_status.in_progress}</div>
            <div className="stat-label">In Progress</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-completed)' }}>{stats.by_status.completed}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.overdue_count}</div>
            <div className="stat-label">Overdue</div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="search-bar">
          <input
            type="text"
            className="input search-input"
            placeholder="Search work items..."
            onChange={e => handleSearchChange(e.target.value)}
          />
          <button className="btn btn-secondary" onClick={() => setFilterOpen(!filterOpen)}>
            {filterOpen ? '▲ Hide Filters' : '▼ Show Filters'}
          </button>
          <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
        </div>
        {filterOpen && (
          <div className="filter-content">
            <div className="filter-grid">
              <div className="filter-section">
                <div className="filter-section-title">Status</div>
                <div className="checkbox-group">
                  {STATUS_OPTIONS.map(s => (
                    <label key={s} className={`checkbox-label ${(filters.status || []).includes(s) ? 'checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={(filters.status || []).includes(s)}
                        onChange={e => handleStatusFilter(s, e.target.checked)}
                      />
                      {s.replace('_', ' ')}
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">Priority</div>
                <div className="checkbox-group">
                  {PRIORITY_OPTIONS.map(p => (
                    <label key={p} className={`checkbox-label ${(filters.priority || []).includes(p) ? 'checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={(filters.priority || []).includes(p)}
                        onChange={e => handlePriorityFilter(p, e.target.checked)}
                      />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">Due Date</div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                  <input
                    type="date"
                    className="input"
                    value={filters.due_date_from || ''}
                    onChange={e => setFilter('due_date_from', e.target.value || undefined)}
                    placeholder="From"
                  />
                  <input
                    type="date"
                    className="input"
                    value={filters.due_date_to || ''}
                    onChange={e => setFilter('due_date_to', e.target.value || undefined)}
                    placeholder="To"
                  />
                </div>
              </div>
              <div className="filter-section">
                <div className="filter-section-title">Sort</div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                  <select
                    className="select"
                    value={filters.sort_by || 'created_at'}
                    onChange={e => setFilter('sort_by', e.target.value as SortBy)}
                  >
                    {SORT_BY_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                  <select
                    className="select"
                    value={filters.sort_order || 'desc'}
                    onChange={e => setFilter('sort_order', e.target.value as SortOrder)}
                  >
                    {SORT_ORDER_OPTIONS.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-title">Error</div>
            <div className="empty-state-desc">{error}</div>
            <button className="btn btn-primary" onClick={() => loadData(filters)}>Retry</button>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No work items yet</div>
            <div className="empty-state-desc">Create your first item to get started</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create your first item</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              keyField="id"
              onRowClick={row => navigate(`/work-items/${row.id}`)}
              sortBy={filters.sort_by}
              sortOrder={filters.sort_order}
              onSort={handleSort}
            />
            <div className="pagination">
              <button
                className="btn btn-secondary"
                onClick={() => handlePageChange(meta.page - 1)}
                disabled={meta.page === 1}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {meta.page} of {meta.total_pages} ({meta.total} items)
              </span>
              <button
                className="btn btn-secondary"
                onClick={() => handlePageChange(meta.page + 1)}
                disabled={meta.page >= meta.total_pages}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
      <button className="fab" onClick={() => setShowModal(true)} title="Create work item">+</button>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Work Item</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="input"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={form.description || ''}
                    onChange={e => setForm({ ...form, description: e.target.value || null })}
                    maxLength={1000}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as Status })}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="select"
                    value={form.priority}
                    onChange={e => setForm({ ...form, priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.due_date ? form.due_date.slice(0, 16) : ''}
                    onChange={e => setForm({ ...form, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={form.category_id || ''}
                    onChange={e => setForm({ ...form, category_id: e.target.value || null })}
                  >
                    <option value="">None</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.title.trim()}>
                  {saving ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}