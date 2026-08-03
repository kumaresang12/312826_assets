import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ModuleStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  deployed: 'pill-purple',
  stable: 'pill-green',
};
export default function ModulesPage() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ModuleListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedModule, setSelectedModule] = useState<ModuleResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', wave: 0, description: '', target_bundle_size_kb: 200, target_lcp_seconds: 2.0, target_test_coverage: 85 });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadModules = async (params: ModuleListParams = {}) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadModules(filters);
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const created = await create_module(createForm);
      setModules((prev) => [...prev, created]);
      setShowCreateModal(false);
      setCreateForm({ name: '', wave: 0, description: '', target_bundle_size_kb: 200, target_lcp_seconds: 2.0, target_test_coverage: 85 });
      showToast('Module created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedModule) return;
    setSubmitting(true);
    try {
      const updated = await update_module(selectedModule.id, editForm);
      setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setShowEditModal(false);
      setSelectedModule(null);
      showToast('Module updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setModules((prev) => prev.filter((m) => m.id !== mod.id));
      showToast('Module deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (mod: ModuleResponse) => {
    setSelectedModule(mod);
    setEditForm({ name: mod.name, description: mod.description, status: mod.status, target_bundle_size_kb: mod.target_bundle_size_kb, target_lcp_seconds: mod.target_lcp_seconds, target_test_coverage: mod.target_test_coverage });
    setShowEditModal(true);
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => <span className="wave-badge">{v as number}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ModuleStatus]}`}>{v as string}</span> },
    { key: 'target_bundle_size_kb', header: 'Bundle', render: (v) => `${v} KB` },
    { key: 'target_lcp_seconds', header: 'LCP', render: (v) => `${v}s` },
    { key: 'target_test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" type="text" placeholder="Search modules..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave ?? ''} onChange={(e) => setFilters((prev) => ({ ...prev, wave: e.target.value ? Number(e.target.value) : undefined }))}>
            <option value="">All Waves</option>
            {WAVE_OPTIONS.map((w) => (<option key={w} value={w}>Wave {w}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value || undefined) as ModuleStatus | undefined }))}>
            <option value="">All Statuses</option>
            {MODULE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={modules}
          columns={columns}
          loading={loading}
          emptyMessage="No modules found"
          actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => navigate(`/modules/${row.id}`)} title="View">👁️</button>
              <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Create Module<button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={createForm.wave} onChange={(e) => setCreateForm((prev) => ({ ...prev, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map((w) => (<option key={w} value={w}>Wave {w}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm((prev) => ({ ...prev, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input className="form-input" type="number" value={createForm.target_bundle_size_kb ?? 200} onChange={(e) => setCreateForm((prev) => ({ ...prev, target_bundle_size_kb: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target LCP (seconds)</label>
                <input className="form-input" type="number" step="0.1" value={createForm.target_lcp_seconds ?? 2.0} onChange={(e) => setCreateForm((prev) => ({ ...prev, target_lcp_seconds: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={createForm.target_test_coverage ?? 85} onChange={(e) => setCreateForm((prev) => ({ ...prev, target_test_coverage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.description}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Edit Module<button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input className="form-input" type="number" value={editForm.target_bundle_size_kb ?? 0} onChange={(e) => setEditForm((prev) => ({ ...prev, target_bundle_size_kb: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target LCP (seconds)</label>
                <input className="form-input" type="number" step="0.1" value={editForm.target_lcp_seconds ?? 0} onChange={(e) => setEditForm((prev) => ({ ...prev, target_lcp_seconds: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.target_test_coverage ?? 0} onChange={(e) => setEditForm((prev) => ({ ...prev, target_test_coverage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}