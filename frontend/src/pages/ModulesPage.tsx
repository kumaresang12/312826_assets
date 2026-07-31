import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
const progressClass = (p: number) => p <= 50 ? 'progress-low' : p <= 80 ? 'progress-mid' : 'progress-high';
export default function ModulesPage() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', phase: 1, priority: 5, start_week: 1, end_week: 2, status: 'not_started', progress: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (p: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(p);
      setModules(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters((f) => ({ ...f, search: searchInput || undefined, page: 1 })); }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [searchInput]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ name: '', phase: 1, priority: 5, start_week: 1, end_week: 2, status: 'not_started', progress: 0 }); setModalOpen(true); };
  const openEdit = (m: ModuleResponse) => { setEditItem(m); setForm({ name: m.name, description: m.description || '', phase: m.phase, priority: m.priority, start_week: m.start_week, end_week: m.end_week, status: m.status, progress: m.progress, test_coverage: m.test_coverage ?? undefined, notes: m.notes || '' }); setModalOpen(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_module(editItem.id, form as ModuleUpdate);
        setModules((ms) => ms.map((m) => (m.id === updated.id ? updated : m)));
        setToast('Module updated');
      } else {
        const created = await create_module(form);
        setModules((ms) => [created, ...ms]);
        setTotal((t) => t + 1);
        setToast('Module created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      setModules((ms) => ms.filter((m) => m.id !== id));
      setTotal((t) => t - 1);
      setToast('Module deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as ModuleStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress', header: 'Progress', render: (v) => (<div className="progress-bar"><div className={`progress-fill ${progressClass(v as number)}`} style={{ width: `${v}%` }} /></div>) },
    { key: 'start_week', header: 'Start Week', render: (v) => `W${v}` },
    { key: 'end_week', header: 'End Week', render: (v) => `W${v}` },
    { key: 'test_coverage', header: 'Test Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'priority', header: 'Priority' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search modules..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ModuleStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {[1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={modules} columns={columns} actions={(row) => (
            <>
              <button className="btn-icon" title="View" onClick={() => navigate(`/modules/${row.id}`)}>👁️</button>
              <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
        )}
        {total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Module' : 'Create Module'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority (1-10)</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Start Week</label>
                  <input type="number" className="form-input" min={1} max={26} value={form.start_week} onChange={(e) => setForm({ ...form, start_week: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">End Week</label>
                  <input type="number" className="form-input" min={1} max={26} value={form.end_week} onChange={(e) => setForm({ ...form, end_week: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleStatus })}>
                    {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Progress (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}