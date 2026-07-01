import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, get_component, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { CATEGORY_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'pending': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'completed': return 'pill-green';
    case 'verified': return 'pill-purple';
    default: return 'pill-gray';
  }
};
export default function ComponentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    category: (searchParams.get('category') as ComponentListParams['category']) || undefined,
    migration_status: (searchParams.get('migration_status') as ComponentListParams['migration_status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    category: 'atom',
    react_path: '',
    angular_path: '',
    migration_status: 'pending',
    props_count: 0,
    has_state: false,
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [detailItem, setDetailItem] = useState<ComponentResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters.category, filters.migration_status, filters.page]);
  useEffect(() => {
    if (id) {
      setDetailLoading(true);
      get_component(id)
        .then(setDetailItem)
        .catch(e => setToast((e as Error).message))
        .finally(() => setDetailLoading(false));
    } else {
      setDetailItem(null);
    }
  }, [id]);
  const handleSearchChange = (val: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: val, page: 1 }));
      loadData({ ...filters, search: val, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', category: 'atom', react_path: '', angular_path: '', migration_status: 'pending', props_count: 0, has_state: false, notes: '' });
    setModalOpen(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      category: item.category,
      react_path: item.react_path,
      angular_path: item.angular_path || '',
      migration_status: item.migration_status,
      props_count: item.props_count,
      has_state: item.has_state,
      notes: item.notes || '',
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        if (detailItem?.id === updated.id) setDetailItem(updated);
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete component "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, newStatus: ComponentResponse['migration_status']) => {
    try {
      const updated = await update_component(item.id, { migration_status: newStatus });
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => setModalOpen(false)}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h3>
          <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label required">Name</label>
            <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label required">Category</label>
            <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as ComponentCreate['category'] })}>
              {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label required">React Path</label>
            <input className="form-input" value={form.react_path} onChange={e => setForm({ ...form, react_path: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Angular Path</label>
            <input className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Migration Status</label>
            <select className="form-select" value={form.migration_status} onChange={e => setForm({ ...form, migration_status: e.target.value as ComponentCreate['migration_status'] })}>
              {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Props Count</label>
            <input className="form-input" type="number" min="0" value={form.props_count || 0} onChange={e => setForm({ ...form, props_count: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input type="checkbox" checked={form.has_state || false} onChange={e => setForm({ ...form, has_state: e.target.checked })} />
              Has State
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.react_path}>
            {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
  if (id && detailItem) {
    return (
      <div>
        <a href="#" className="back-link" onClick={(e) => { e.preventDefault(); navigate('/components'); }}>← Back to Components</a>
        <div className="page-header">
          <h2 className="page-title">{detailItem.name}</h2>
          <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Category</div><div className="detail-value">{detailItem.category}</div></div>
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(detailItem.migration_status)}`}>{detailItem.migration_status}</span></div></div>
              <div className="detail-item"><div className="detail-label">React Path</div><div className="detail-value">{detailItem.react_path}</div></div>
              <div className="detail-item"><div className="detail-label">Angular Path</div><div className="detail-value">{detailItem.angular_path || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Props Count</div><div className="detail-value">{detailItem.props_count}</div></div>
              <div className="detail-item"><div className="detail-label">Has State</div><div className="detail-value">{detailItem.has_state ? '✓ Yes' : '✗ No'}</div></div>
              <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{detailItem.description || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Notes</div><div className="detail-value">{detailItem.notes || '—'}</div></div>
              <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div></div>
              <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(detailItem.updated_at).toLocaleString()}</div></div>
            </div>
          </div>
        </div>
        {modalOpen && renderModal()}
        {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      </div>
    );
  }
  if (id && detailLoading) {
    return <div className="loading"><div className="spinner"></div>Loading component...</div>;
  }
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'migration_status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${statusPillClass(String(v))}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{String(v)}</span>
        {statusDropdown === row.id && (
          <div className="dropdown-menu">
            {MIGRATION_STATUS_OPTIONS.map(s => (
              <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'react_path', header: 'React Path' },
    { key: 'props_count', header: 'Props', render: v => String(v) },
    { key: 'has_state', header: 'State', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="View" onClick={() => navigate(`/components/${row.id}`)}>👁</button>
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Components ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search components..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value as ComponentListParams['category'] || undefined, page: 1 })}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_status || ''} onChange={e => setFilters({ ...filters, migration_status: e.target.value as ComponentListParams['migration_status'] || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          ) : (
            <DataTable<ComponentResponse> data={items} columns={columns} keyField="id" />
          )}
        </div>
      </div>
      {!loading && total > (filters.page_size || 20) && (
        <div className="pagination">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {modalOpen && renderModal()}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}