import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, ModulePhase } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    phase: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', component_count: 1, phase: 'foundation', priority: 3 });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadModules(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_module(form);
      setShowModal(false);
      setForm({ name: '', component_count: 1, phase: 'foundation', priority: 3 });
      setToast('Module created');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingModule) return;
    setSubmitting(true);
    try {
      await update_module(editingModule.id, editForm);
      setEditingModule(null);
      setToast('Module updated');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setToast('Module deleted');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description || '',
      component_count: mod.component_count,
      status: mod.status,
      phase: mod.phase,
      priority: mod.priority,
      progress_percent: mod.progress_percent,
      target_completion_date: mod.target_completion_date || '',
      owner: mod.owner || '',
    });
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={() => navigate(`/modules/${row.id}`)}>{row.name}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'phase', header: 'Phase', render: (v) => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className="priority-badge">{Array.from({ length: 5 }).map((_, i) => <span key={i} className={i < Number(v) ? 'star' : 'star-empty'}>★</span>)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => <div><div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div><div className="progress-text">{v}%</div></div> },
    { key: 'component_count', header: 'Components' },
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'target_completion_date', header: 'Target Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search modules..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value as ModulePhase || undefined, page: 1 }))}>
            <option value="">All</option>
            {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : modules.length === 0 ? (
          <div className="empty-state">No modules found</div>
        ) : (
          <>
            <DataTable<ModuleResponse> data={modules} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {modules.length} of {total} modules</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '2.25rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Module</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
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
              <div className="form-group">
                <label className="form-label required">Component Count</label>
                <input type="number" className="form-input" min={1} max={500} value={form.component_count} onChange={(e) => setForm({ ...form, component_count: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ModulePhase })}>
                  {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority (1-5)</label>
                <input type="number" className="form-input" min={1} max={5} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_completion_date || ''} onChange={(e) => setForm({ ...form, target_completion_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setEditingModule(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Count</label>
                <input type="number" className="form-input" min={1} max={500} value={editForm.component_count || ''} onChange={(e) => setEditForm({ ...editForm, component_count: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: e.target.value as ModulePhase })}>
                  {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority (1-5)</label>
                <input type="number" className="form-input" min={1} max={5} value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress %</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_completion_date || ''} onChange={(e) => setEditForm({ ...editForm, target_completion_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editForm.owner || ''} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}