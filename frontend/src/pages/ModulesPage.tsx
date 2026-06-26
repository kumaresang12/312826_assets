import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS } from '../types';
const statusPillClass = (s: ModuleStatus) => {
  const map: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', deprecated: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    wave: undefined,
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    sort_by: 'wave',
    order: 'asc',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [form, setForm] = useState<ModuleCreate>({ name: '', wave: 0, description: '' });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleSort = (key: string) => {
    setFilters((f) => ({
      ...f,
      sort_by: key as ModuleListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };
  const handleCreate = async () => {
    try {
      await create_module(form);
      setShowModal(false);
      setForm({ name: '', wave: 0, description: '' });
      setToast('Module created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, editForm);
      setEditingModule(null);
      setToast('Module updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as ModuleStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div>
        <div className="progress-bar" style={{ width: 80 }}><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'traffic_percent', header: 'Traffic %' },
    { key: 'target_load_time_ms', header: 'Target Load (ms)' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => { setEditingModule(row); setEditForm({ name: row.name, wave: row.wave, description: row.description, status: row.status, progress_percent: row.progress_percent, traffic_percent: row.traffic_percent, target_load_time_ms: row.target_load_time_ms }); }}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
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
          <input className="input" placeholder="Search modules..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave ?? ''} onChange={(e) => setFilters((f) => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
            <option value="">All Waves</option>
            {[0, 1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as ModuleStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={modules} columns={columns} onRowClick={(row) => navigate(`/modules/${row.id}`)} sortBy={filters.sort_by} sortOrder={filters.order} onSort={handleSort} />
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Module</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) })}>
                  {[0, 1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic %</label>
                <input className="form-input" type="number" min="0" max="100" value={form.traffic_percent ?? ''} onChange={(e) => setForm({ ...form, traffic_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Load Time (ms)</label>
                <input className="form-input" type="number" min="0" value={form.target_load_time_ms ?? ''} onChange={(e) => setForm({ ...form, target_load_time_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.name || !form.description}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="modal-close" onClick={() => setEditingModule(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name ?? ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editForm.wave ?? 0} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                  {[0, 1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status ?? 'not_started'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Progress %</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? 0} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic %</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.traffic_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, traffic_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Load Time (ms)</label>
                <input className="form-input" type="number" min="0" value={editForm.target_load_time_ms ?? ''} onChange={(e) => setEditForm({ ...editForm, target_load_time_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}