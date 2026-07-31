import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, ComponentPhase, ComponentComplexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PHASE_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPill = (s: ComponentStatus) => {
  const cls = s === 'not_started' ? 'pill-gray' : s === 'in_progress' ? 'pill-blue' : s === 'testing' ? 'pill-yellow' : 'pill-green';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};
const phasePill = (p: ComponentPhase) => {
  const cls = p === 'foundation' ? 'pill-purple' : p === 'pilot' ? 'pill-orange' : p === 'core_features' ? 'pill-blue' : p === 'complex_features' ? 'pill-indigo' : 'pill-teal';
  return <span className={`pill ${cls}`}>{p.replace('_', ' ')}</span>;
};
const complexityPill = (c: ComponentComplexity | null) => {
  if (!c) return '-';
  const cls = c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-yellow' : 'pill-red';
  return <span className={`pill ${cls}`}>{c}</span>;
};

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', phase: 'foundation', status: 'not_started' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (p: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(p);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => { setEditItem(null); setForm({ name: '', phase: 'foundation', status: 'not_started' }); setModalOpen(true); };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path || undefined,
      react_path: item.react_path || undefined,
      phase: item.phase,
      status: item.status,
      complexity: item.complexity || undefined,
      assignee: item.assignee || undefined,
      estimated_hours: item.estimated_hours || undefined,
      actual_hours: item.actual_hours || undefined,
      notes: item.notes || undefined
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems([created, ...items]);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (_, r) => phasePill(r.phase) },
    { key: 'status', header: 'Status', render: (_, r) => statusPill(r.status) },
    { key: 'complexity', header: 'Complexity', render: (_, r) => complexityPill(r.complexity) },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => v ?? '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v ?? '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as ComponentPhase || undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {COMPONENT_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={r => navigate(`/components/${r.id}`)}
            actions={r => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEdit(r)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</span>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value as ComponentPhase })} required>
                    {COMPONENT_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'not_started'} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity || ''} onChange={e => setForm({ ...form, complexity: e.target.value as ComponentComplexity || undefined })}>
                    <option value="">Select...</option>
                    {COMPONENT_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input className="form-input" type="number" min="0" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}