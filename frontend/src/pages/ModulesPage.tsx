import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ModuleResponse | null>(null);
  const [formData, setFormData] = useState<ModuleCreate>({ name: '', phase: 'foundation', priority: 5 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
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

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: val || undefined })), 300));
  };

  const statusClass = (s: string) => {
    if (s === 'pending') return 'pill-gray';
    if (s === 'in_progress') return 'pill-blue';
    if (s === 'completed') return 'pill-green';
    return 'pill-red';
  };

  const phaseClass = (p: string) => {
    if (p === 'foundation') return 'pill-purple';
    if (p === 'pilot') return 'pill-orange';
    if (p === 'accelerated') return 'pill-blue';
    return 'pill-green';
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span className={`pill ${phaseClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority' },
    { key: 'progress', header: 'Progress', render: (v) => (
      <div className="progress-cell">
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span className="progress-text">{v}%</span>
      </div>
    )},
    { key: 'traffic_percentage', header: 'Traffic %' },
    { key: 'assigned_developer', header: 'Developer', render: (v) => v ?? '—' },
  ];

  const openCreate = () => {
    setEditing(null);
    setFormData({ name: '', phase: 'foundation', priority: 5 });
    setShowModal(true);
  };

  const openEdit = (mod: ModuleResponse) => {
    setEditing(mod);
    setFormData({
      name: mod.name,
      phase: mod.phase,
      priority: mod.priority,
      description: mod.description ?? undefined,
      traffic_percentage: mod.traffic_percentage,
      target_fcp_ms: mod.target_fcp_ms,
      target_tti_ms: mod.target_tti_ms,
      assigned_developer: mod.assigned_developer ?? undefined,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editing) {
        const updateData: ModuleUpdate = { ...formData };
        await update_module(editing.id, updateData);
        setToast('Module updated');
      } else {
        await create_module(formData);
        setToast('Module created');
      }
      setShowModal(false);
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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search modules..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined }))}
        >
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.phase ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value as ModuleListParams['phase'] || undefined }))}
        >
          <option value="">All Phases</option>
          {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={modules}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Module' : 'Add Module'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description ?? ''} onChange={(e) => setFormData({ ...formData, description: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={formData.phase} onChange={(e) => setFormData({ ...formData, phase: e.target.value as ModuleCreate['phase'] })}>
                  {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-10) <span className="required">*</span></label>
                <input className="form-input" type="number" min={1} max={10} value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Traffic %</label>
                <input className="form-input" type="number" min={0} max={100} value={formData.traffic_percentage ?? ''} onChange={(e) => setFormData({ ...formData, traffic_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target FCP (ms)</label>
                <input className="form-input" type="number" min={0} value={formData.target_fcp_ms ?? ''} onChange={(e) => setFormData({ ...formData, target_fcp_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target TTI (ms)</label>
                <input className="form-input" type="number" min={0} value={formData.target_tti_ms ?? ''} onChange={(e) => setFormData({ ...formData, target_tti_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Developer</label>
                <input className="form-input" value={formData.assigned_developer ?? ''} onChange={(e) => setFormData({ ...formData, assigned_developer: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}