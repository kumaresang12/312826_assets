import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    priority: undefined,
    page: 1,
    page_size: 20
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreateRequest>({ name: '', react_path: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [statusEditing, setStatusEditing] = useState<string | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', react_path: '', priority: 'medium', status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      react_path: item.react_path,
      angular_path: item.angular_path,
      priority: item.priority,
      status: item.status,
      description: item.description,
      estimated_hours: item.estimated_hours,
      assigned_to: item.assigned_to
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdateRequest = { ...form, actual_hours: editItem.actual_hours };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, newStatus: Status) => {
    setStatusEditing(item.id);
    try {
      await update_component(item.id, { status: newStatus });
      setComponents(prev => prev.map(c => c.id === item.id ? { ...c, status: newStatus } : c));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setStatusEditing(null);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className="inline-select"
          value={row.status}
          onChange={e => handleStatusChange(row, e.target.value as Status)}
          disabled={statusEditing === row.id}
          onClick={e => e.stopPropagation()}
        >
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    { key: 'assigned_to', header: 'Assigned To', render: (val) => String(val || '-') },
    { key: 'estimated_hours', header: 'Est. Hours', render: (val) => val !== null ? String(val) : '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (val) => val !== null ? String(val) : '-' },
    { key: 'updated_at', header: 'Updated', render: (val) => formatDate(String(val)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search components..."
            defaultValue={filters.search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="select"
            value={filters.priority || ''}
            onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable
              data={components}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)} title="View">👁</button>
                  <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
                </>
              )}
            />
            {components.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {components.length} of {total} components</span>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                  <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">React Path</label>
                <input className="form-input" value={form.react_path} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours ?? ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.react_path}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}