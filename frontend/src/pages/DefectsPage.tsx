import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectPriority, DefectStatus, ComponentResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const priorityPill = (p: DefectPriority) => {
  const cls = p === 'P0' ? 'pill-red' : p === 'P1' ? 'pill-orange' : p === 'P2' ? 'pill-yellow' : 'pill-gray';
  return <span className={`pill ${cls}`}>{p}</span>;
};
const statusPill = (s: DefectStatus) => {
  const cls = s === 'open' ? 'pill-red' : s === 'in_progress' ? 'pill-blue' : s === 'resolved' ? 'pill-green' : 'pill-gray';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};

export default function DefectsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DefectListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', priority: 'P2', status: 'open' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (p: DefectListParams) => {
    setLoading(true);
    try {
      const data = await list_defects(p);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => { setEditItem(null); setForm({ title: '', priority: 'P2', status: 'open' }); setModalOpen(true); };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || undefined,
      priority: item.priority,
      status: item.status,
      component_id: item.component_id || undefined,
      assignee: item.assignee || undefined,
      steps_to_reproduce: item.steps_to_reproduce || undefined,
      expected_behavior: item.expected_behavior || undefined,
      actual_behavior: item.actual_behavior || undefined,
      resolution_notes: item.resolution_notes || undefined
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updated = await update_defect(editItem.id, form as DefectUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setItems([created, ...items]);
        setToast('Defect created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (_, r) => priorityPill(r.priority) },
    { key: 'status', header: 'Status', render: (_, r) => statusPill(r.status) },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as DefectPriority || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DefectStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={r => navigate(`/defects/${r.id}`)}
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
              <span className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</span>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as DefectPriority })} required>
                    {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={e => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">Select...</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Steps to Reproduce</label>
                  <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm({ ...form, steps_to_reproduce: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Expected Behavior</label>
                  <input className="form-input" value={form.expected_behavior || ''} onChange={e => setForm({ ...form, expected_behavior: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Behavior</label>
                  <input className="form-input" value={form.actual_behavior || ''} onChange={e => setForm({ ...form, actual_behavior: e.target.value })} />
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