import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { STATUS_OPTIONS, WAVE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', wave: 'foundation' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ComponentListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', wave: 'foundation' });
    setShowModal(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path,
      react_path: item.react_path || undefined,
      wave: item.wave,
      status: item.status,
      complexity: item.complexity || undefined,
      assignee: item.assignee || undefined,
      notes: item.notes || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        const updated = await update_component(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast('Component created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, newStatus: string) => {
    try {
      const updated = await update_component(item.id, { status: newStatus as ComponentResponse['status'] });
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)}>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'complexity', header: 'Complexity', render: (v) => v ? <span className={`pill pill-${v}`}>{String(v)}</span> : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v ? String(v) : '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => <span title={String(v)}>{formatRelativeTime(String(v))}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-icon delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={e => handleFilterChange('wave', e.target.value)}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<ComponentResponse> data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/components/${row.id}`)} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input type="text" className="form-input" value={form.angular_path} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: e.target.value as ComponentCreate['wave'] }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentCreate['status'] }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ComponentCreate['complexity'] || undefined }))}>
                  <option value="">Select...</option>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.angular_path}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default ComponentsPage;