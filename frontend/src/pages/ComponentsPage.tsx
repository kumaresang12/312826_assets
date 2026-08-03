import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', wave: 'alpha', priority: 3 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setItems(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', wave: 'alpha', priority: 3 });
    setShowModal(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', angular_path: item.angular_path || '', wave: item.wave, priority: item.priority, assigned_to: item.assigned_to || '' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form, react_path: (form as ComponentUpdate).react_path, status: (form as ComponentUpdate).status, notes: (form as ComponentUpdate).notes };
        const updated = await update_component(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems([created, ...items]);
        setTotal(total + 1);
        setToast('Component created');
      }
      setShowModal(false);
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
      setItems(items.filter(i => i.id !== id));
      setTotal(total - 1);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'wave', header: 'Wave', render: (_, row) => <span className={`badge badge-${row.wave}`}>{row.wave.toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status.replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (_, row) => <span className="priority-stars">{'★'.repeat(6 - row.priority)}{'☆'.repeat(row.priority - 1)}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (_, row) => row.assigned_to || '-' },
    { key: 'updated_at', header: 'Updated', render: (_, row) => new Date(row.updated_at).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined }))}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value as ComponentListParams['wave'] || undefined }))}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.toUpperCase()}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/components/${row.id}`)} actions={row => (
            <div className="actions">
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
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
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={(form as ComponentUpdate).react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value } as ComponentCreate)} />
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as ComponentCreate['wave'] })}>
                    {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as ComponentUpdate).status || editItem.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentUpdate['status'] } as ComponentCreate)}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={(form as ComponentUpdate).notes || ''} onChange={e => setForm({ ...form, notes: e.target.value } as ComponentCreate)} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}