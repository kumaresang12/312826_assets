import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MODULE_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, Complexity } from '../types';
export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const navigate = useNavigate();
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async (data: ModuleCreate) => {
    try {
      await create_module(data);
      setShowCreateModal(false);
      setToast('Module created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async (data: ModuleUpdate) => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, data);
      setShowEditModal(false);
      setEditingModule(null);
      setToast('Module updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (module: ModuleResponse, newStatus: ModuleStatus) => {
    try {
      await update_module(module.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ModuleStatus) => {
    const colors: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
    return colors[status] || 'pill-gray';
  };
  const getComplexityPill = (complexity: Complexity) => {
    const colors: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return colors[complexity] || 'pill-gray';
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <strong>{row.name}</strong> },
    { key: 'wave', header: 'Wave', render: (v) => <span className="wave-badge">Wave {v as number}</span> },
    { key: 'complexity', header: 'Complexity', render: (v, row) => <span className={`pill ${getComplexityPill(row.complexity)}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="status-dropdown">
        <span className={`pill ${getStatusPill(row.status)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {row.status.replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {MODULE_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'progress', header: 'Progress', render: (v) => (
      <div style={{ minWidth: 100 }}>
        <div style={{ fontSize: 12, marginBottom: 4 }}>{v as number}%</div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v as number}%` }} /></div>
      </div>
    )},
    { key: 'smart_pointer_adoption', header: 'Smart Ptr', render: (v) => `${(v as number).toFixed(1)}%` },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${(v as number).toFixed(1)}%` },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div onClick={() => setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search modules..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {[1,2,3,4].map(w => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters(f => ({ ...f, complexity: e.target.value as Complexity || undefined, page: 1 }))}>
          <option value="">All Complexity</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={modules} columns={columns} keyField="id" actions={(row) => (
            <>
              <button className="icon-btn" title="View" onClick={() => navigate(`/modules/${row.id}`)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button className="icon-btn" title="Edit" onClick={() => { setEditingModule(row); setShowEditModal(true); }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </>
          )} />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && <CreateModuleModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />}
      {showEditModal && editingModule && <EditModuleModal module={editingModule} onClose={() => { setShowEditModal(false); setEditingModule(null); }} onSubmit={handleUpdate} />}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
function CreateModuleModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: ModuleCreate) => void }) {
  const [form, setForm] = useState<ModuleCreate>({ name: '', wave: 1, complexity: 'low', lines_of_code: 1 });
  const [deps, setDeps] = useState('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...form, dependencies: deps ? deps.split(',').map(d => d.trim()) : undefined });
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Add Module</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Wave</label>
              <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                {[1,2,3,4].map(w => <option key={w} value={w}>Wave {w}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Complexity</label>
              <select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Lines of Code</label>
              <input type="number" className="form-input" required min={1} value={form.lines_of_code} onChange={e => setForm(f => ({ ...f, lines_of_code: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Dependencies (comma-separated)</label>
              <input className="form-input" value={deps} onChange={e => setDeps(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}
function EditModuleModal({ module, onClose, onSubmit }: { module: ModuleResponse; onClose: () => void; onSubmit: (data: ModuleUpdate) => void }) {
  const [form, setForm] = useState<ModuleUpdate>({
    description: module.description || '',
    status: module.status,
    progress: module.progress,
    smart_pointer_adoption: module.smart_pointer_adoption,
    stl_adoption: module.stl_adoption,
    test_coverage: module.test_coverage,
    notes: module.notes || '',
  });
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSubmit(form); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Progress (%)</label>
              <input type="number" className="form-input" min={0} max={100} value={form.progress} onChange={e => setForm(f => ({ ...f, progress: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Smart Pointer Adoption (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.smart_pointer_adoption} onChange={e => setForm(f => ({ ...f, smart_pointer_adoption: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">STL Adoption (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.stl_adoption} onChange={e => setForm(f => ({ ...f, stl_adoption: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Test Coverage (%)</label>
              <input type="number" className="form-input" min={0} max={100} step="0.1" value={form.test_coverage} onChange={e => setForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}