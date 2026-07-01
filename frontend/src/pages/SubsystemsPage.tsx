import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_subsystems, create_subsystem, update_subsystem, delete_subsystem } from '../api-client';
import { LAYER_OPTIONS, SUBSYSTEM_STATUS_OPTIONS } from '../types';
import type { SubsystemResponse, SubsystemCreate, SubsystemUpdate, SubsystemListParams, Layer, SubsystemStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function SubsystemsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<SubsystemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SubsystemListParams>({
    search: searchParams.get('search') || '',
    layer: (searchParams.get('layer') as Layer) || undefined,
    status: (searchParams.get('status') as SubsystemStatus) || undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<SubsystemResponse | null>(null);
  const [form, setForm] = useState<SubsystemCreate>({ name: '', layer: 'io' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: SubsystemListParams) => {
    setLoading(true);
    try {
      const res = await list_subsystems(params);
      setItems(res.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters.layer, filters.status]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val })), 300);
    setDebounce(t);
  };
  useEffect(() => {
    if (filters.search !== undefined) loadData(filters);
  }, [filters.search]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', layer: 'io' });
    setShowModal(true);
  };
  const openEdit = (item: SubsystemResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, layer: item.layer, status: item.status, source_file_path: item.source_file_path, target_header_path: item.target_header_path, lines_of_code: item.lines_of_code, notes: item.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_subsystem(editItem.id, form as SubsystemUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Subsystem updated');
      } else {
        const created = await create_subsystem(form);
        setItems([...items, created]);
        setToast('Subsystem created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this subsystem?')) return;
    try {
      await delete_subsystem(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Subsystem deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: SubsystemResponse, newStatus: SubsystemStatus) => {
    try {
      const updated = await update_subsystem(item.id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<SubsystemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'layer', header: 'Layer', render: (v) => <span style={{ textTransform: 'uppercase' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as SubsystemStatus)}>
        {SUBSYSTEM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${Number(v) || 0}%` }} /></div>
        <span>{Number(v) || 0}%</span>
      </div>
    )},
    { key: 'lines_of_code', header: 'LOC', render: v => v ? Number(v).toLocaleString() : '-' },
    { key: 'updated_at', header: 'Updated', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="View" onClick={() => navigate(`/subsystems/${row.id}`)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Subsystems</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Subsystem</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.layer || ''} onChange={e => setFilters(f => ({ ...f, layer: e.target.value as Layer || undefined }))}>
          <option value="">All Layers</option>
          {LAYER_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as SubsystemStatus || undefined }))}>
          <option value="">All Statuses</option>
          {SUBSYSTEM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<SubsystemResponse> data={items} columns={columns} loading={loading} emptyMessage="No subsystems found." />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Subsystem' : 'New Subsystem'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Layer <span className="required">*</span></label>
                <select className="form-select" value={form.layer} onChange={e => setForm(f => ({ ...f, layer: e.target.value as Layer }))}>
                  {LAYER_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as SubsystemStatus }))}>
                    {SUBSYSTEM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Source File Path</label>
                <input className="form-input" value={form.source_file_path || ''} onChange={e => setForm(f => ({ ...f, source_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Header Path</label>
                <input className="form-input" value={form.target_header_path || ''} onChange={e => setForm(f => ({ ...f, target_header_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lines of Code</label>
                <input className="form-input" type="number" value={form.lines_of_code || ''} onChange={e => setForm(f => ({ ...f, lines_of_code: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}