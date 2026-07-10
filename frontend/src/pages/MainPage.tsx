import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_work_items, get_work_items_stats, get_categories, create_work_item, update_work_item_status, delete_work_item } from '../api-client';
import type { WorkItemResponse, WorkItemListParams, WorkItemStatsResponse, WorkItemCreate, CategoryResponse, Status, Priority, SortBy, SortOrder } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, SORT_BY_OPTIONS, SORT_ORDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MainPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<WorkItemResponse[]>([]);
  const [stats, setStats] = useState<WorkItemStatsResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<WorkItemListParams>({ page: 1, page_size: 20, sort_by: 'created_at', sort_order: 'desc' });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 });
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<WorkItemCreate>({ title: '', description: '', status: 'pending', priority: 'medium', due_date: null, category_id: null });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = useCallback(async (params: WorkItemListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes, catsRes] = await Promise.all([get_work_items(params), get_work_items_stats(), get_categories()]);
      setItems(listRes.items);
      setMeta({ page: listRes.page, total_pages: listRes.total_pages, total: listRes.total });
      setStats(statsRes);
      setCategories(catsRes);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  const setFilter = (key: keyof WorkItemListParams, val: unknown) => setFilters(prev => ({ ...prev, [key]: val, page: 1 }));
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => setFilter('search', value || undefined), 300);
    setDebounceTimer(timer);
  };
  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const current = filters.status || [];
    const updated = checked ? [...current, status] : current.filter(s => s !== status);
    setFilter('status', updated.length > 0 ? updated : undefined);
  };
  const handlePriorityFilterChange = (priority: string, checked: boolean) => {
    const current = filters.priority || [];
    const updated = checked ? [...current, priority] : current.filter(p => p !== priority);
    setFilter('priority', updated.length > 0 ? updated : undefined);
  };
  const clearFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, page_size: 20, sort_by: 'created_at', sort_order: 'desc' });
  };
  const handleSort = (field: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: field as SortBy,
      sort_order: prev.sort_by === field && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };
  const handlePageChange = (newPage: number) => setFilters(prev => ({ ...prev, page: newPage }));
  const handleRowClick = (row: WorkItemResponse) => navigate(`/work-items/${row.id}`);
  const handleStatusChange = async (id: string, status: Status) => {
    setStatusDropdown(null);
    try {
      await update_work_item_status(id, { status });
      setItems(prev => prev.map(item => item.id === id ? { ...item, status } : item));
      showToast('Status updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(id);
      setItems(prev => prev.filter(item => item.id !== id));
      showToast('Work item deleted', 'success');
    } catch (err) { showToast((err as Error).message, 'error'); }
  };
  const openModal = () => {
    setFormData({ title: '', description: '', status: 'pending', priority: 'medium', due_date: null, category_id: null });
    setFormError(null);
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) { setFormError('Title is required'); return; }
    setSubmitting(true);
    setFormError(null);
    try {
      await create_work_item({ ...formData, due_date: formData.due_date || null, category_id: formData.category_id || null });
      setModalOpen(false);
      showToast('Work item created', 'success');
      loadData(filters);
    } catch (err) { setFormError((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    if (days === -1) return 'Overdue by 1 day';
    if (days < -1) return `Overdue by ${Math.abs(days)} days`;
    if (days > 1 && days <= 7) return `Due in ${days} days`;
    return date.toLocaleDateString();
  };
  const truncateTitle = (title: string) => title.length > 40 ? title.substring(0, 40) + '…' : title;
  const columns: Column<WorkItemResponse>[] = [
    { key: 'title', header: 'Title', sortable: true, render: (_, row) => <span title={row.title}>{truncateTitle(row.title)}</span> },
    { key: 'status', header: 'Status', sortable: false, render: (_, row) => (
      <div className="status-dropdown">
        <button className="status-dropdown-btn" onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          <span className={`pill pill-${row.status}`}>{row.status.replace('_', ' ')}</span>
        </button>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {STATUS_OPTIONS.map(s => (
              <button key={s} className="status-dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(row.id, s); }}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => <span className={`pill pill-${row.priority}`}>{row.priority}</span> },
    { key: 'category', header: 'Category', sortable: false, render: (_, row) => row.category ? (
      <span className="category-chip" style={{ background: `${row.category.color}20` }}>
        <span className="category-dot" style={{ background: row.category.color }}></span>
        {row.category.name}
      </span>
    ) : '—' },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (_, row) => (
      <span>
        {formatDate(row.due_date)}
        {row.is_overdue && <span className="pill pill-overdue" style={{ marginLeft: '4px' }}>Overdue</span>}
      </span>
    )},
    { key: 'created_at', header: 'Created', sortable: true, render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: '', render: (_, row) => (
      <button className="btn btn-icon" onClick={(e) => handleDelete(row.id, e)} title="Delete">🗑️</button>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Worklist</h1>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-value">{stats.total}</div><div className="stat-label">Total Items</div></div>
          <div className="stat-card"><div className="stat-value" style={{ color: 'var(--color-pending)' }}>{stats.by_status.pending}</div><div className="stat-label">Pending</div></div>
          <div className="stat-card"><div className="stat-value" style={{ color: 'var(--color-in-progress)' }}>{stats.by_status.in_progress}</div><div className="stat-label">In Progress</div></div>
          <div className="stat-card"><div className="stat-value" style={{ color: 'var(--color-completed)' }}>{stats.by_status.completed}</div><div className="stat-label">Completed</div></div>
          <div className="stat-card"><div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.overdue_count}</div><div className="stat-label">Overdue</div></div>
        </div>
      )}
      <div className="search-bar">
        <input type="text" className="input search-input" placeholder="Search work items..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
      </div>
      <div className="filter-panel">
        <button className="filter-toggle" onClick={() => setFilterOpen(!filterOpen)}>
          <span>Filters {(filters.status?.length || filters.priority?.length || filters.due_date_from || filters.due_date_to) ? '(Active)' : ''}</span>
          <span>{filterOpen ? '▲' : '▼'}</span>
        </button>
        {filterOpen && (
          <div className="filter-content">
            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="checkbox-group">
                {STATUS_OPTIONS.map(s => (
                  <label key={s} className="checkbox-label">
                    <input type="checkbox" checked={filters.status?.includes(s) || false} onChange={(e) => handleStatusFilterChange(s, e.target.checked)} />
                    {s.replace('_', ' ')}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="checkbox-group">
                {PRIORITY_OPTIONS.map(p => (
                  <label key={p} className="checkbox-label">
                    <input type="checkbox" checked={filters.priority?.includes(p) || false} onChange={(e) => handlePriorityFilterChange(p, e.target.checked)} />
                    {p}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date Range</label>
              <div className="date-inputs">
                <input type="date" className="input" value={filters.due_date_from || ''} onChange={(e) => setFilter('due_date_from', e.target.value || undefined)} />
                <input type="date" className="input" value={filters.due_date_to || ''} onChange={(e) => setFilter('due_date_to', e.target.value || undefined)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Sort By</label>
              <select className="select" value={filters.sort_by || 'created_at'} onChange={(e) => setFilter('sort_by', e.target.value as SortBy)}>
                {SORT_BY_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Sort Order</label>
              <select className="select" value={filters.sort_order || 'desc'} onChange={(e) => setFilter('sort_order', e.target.value as SortOrder)}>
                {SORT_ORDER_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="filter-actions">
              <button className="btn btn-secondary" onClick={clearFilters}>Clear Filters</button>
            </div>
          </div>
        )}
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p><button className="btn btn-primary" onClick={() => loadData(filters)}>Retry</button></div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📋</div>
          <div className="empty-title">No work items yet</div>
          <div className="empty-text">Create your first work item to get started</div>
          <button className="btn btn-primary" onClick={openModal}>Create your first item</button>
        </div>
      ) : (
        <>
          <div className="card">
            <DataTable<WorkItemResponse> data={items} columns={columns} onRowClick={handleRowClick} sortBy={filters.sort_by} sortOrder={filters.sort_order} onSort={handleSort} keyExtractor={(row) => row.id} />
          </div>
          <div className="pagination">
            <button className="btn btn-secondary" disabled={meta.page === 1} onClick={() => handlePageChange(meta.page - 1)}>Previous</button>
            <span className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total} items)</span>
            <button className="btn btn-secondary" disabled={meta.page >= meta.total_pages} onClick={() => handlePageChange(meta.page + 1)}>Next</button>
          </div>
        </>
      )}
      <button className="fab" onClick={openModal} title="Add work item">+</button>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Work Item</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <p className="form-error" style={{ marginBottom: 'var(--spacing-md)' }}>{formError}</p>}
                <div className="form-group">
                  <label className="form-label">Title <span className="form-required">*</span></label>
                  <input type="text" className="input" maxLength={100} value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="textarea" maxLength={1000} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="datetime-local" className="input" value={formData.due_date ? formData.due_date.slice(0, 16) : ''} onChange={(e) => setFormData({ ...formData, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="select" value={formData.category_id || ''} onChange={(e) => setFormData({ ...formData, category_id: e.target.value || null })}>
                    <option value="">No category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}