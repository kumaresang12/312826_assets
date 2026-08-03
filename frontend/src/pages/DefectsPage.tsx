import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_defects, list_components, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', component_id: '', severity: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const data = await list_defects(params);
      setItems(data.items);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) { console.error(e); }
    };
    loadComponents();
  }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', component_id: components[0]?.id || '', severity: 'medium' });
    setShowModal(true);
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description || '', component_id: item.component_id, severity: item.severity, steps_to_reproduce: item.steps_to_reproduce || '', reported_by: item.reported_by || '' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = { title: form.title, description: form.description, severity: form.severity, status: (form as DefectUpdate).status, steps_to_reproduce: form.steps_to_reproduce, resolution: (form as DefectUpdate).resolution, assigned_to: (form as DefectUpdate).assigned_to };
        const updated = await update_defect(editItem.id, updateData);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setItems([created, ...items]);
        setTotal(total + 1);
        setToast('Defect created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setItems(items.filter(i => i.id !== id));
      setTotal(total - 1);
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'Defect #', render: (_, row) => <span style={{ fontFamily: 'monospace' }}>{row.defect_number}</span> },
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'component_name', header: 'Component' },
    { key: 'severity', header: 'Severity', render: (_, row) => <span className={`pill pill-${row.severity}`}>{row.severity}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill pill-${row.status}`}>{row.status.replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (_, row) => row.assigned_to || '-' },
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Defect</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by title..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.component_id || ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: e.target.value as DefectListParams['severity'] || undefined }))}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DefectListParams['status'] || undefined }))}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/defects/${row.id}`)} actions={row => (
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
            <div className="modal-header"><span className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</span><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              {!editItem && <div className="form-group"><label className="form-label required">Component</label><select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as DefectCreate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={(form as DefectUpdate).status || editItem.status} onChange={e => setForm({ ...form, status: e.target.value as DefectUpdate['status'] } as DefectCreate)}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>}
              </div>
              <div className="form-group"><label className="form-label">Steps to Reproduce</label><textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm({ ...form, steps_to_reproduce: e.target.value })} /></div>
              {editItem && <div className="form-group"><label className="form-label">Resolution</label><textarea className="form-textarea" value={(form as DefectUpdate).resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value } as DefectCreate)} /></div>}
              {!editItem && <div className="form-group"><label className="form-label">Reported By</label><input className="form-input" value={form.reported_by || ''} onChange={e => setForm({ ...form, reported_by: e.target.value })} /></div>}
              {editItem && <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={(form as DefectUpdate).assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value } as DefectCreate)} /></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.title || (!editItem && !form.component_id)}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}