import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, RiskLevel } from '../types';
import { MODULE_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: ModuleStatus) {
  const colors: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getRiskPill(risk: RiskLevel) {
  const colors: Record<RiskLevel, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
  return <span className={`pill ${colors[risk]}`}>{risk}</span>;
}
export default function ModulesPage() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', risk_level: 'low' });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (search: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_module(createForm);
      setShowModal(false);
      setCreateForm({ name: '', risk_level: 'low' });
      setToast('Module created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_module(editItem.id, editForm);
      setEditItem(null);
      setToast('Module updated');
      loadData(filters);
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
      setToast('Module deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (mod: ModuleResponse) => {
    setEditItem(mod);
    setEditForm({
      name: mod.name,
      description: mod.description ?? '',
      status: mod.status,
      risk_level: mod.risk_level,
      angular_path: mod.angular_path ?? '',
      react_path: mod.react_path ?? '',
      progress: mod.progress,
      estimated_hours: mod.estimated_hours ?? undefined,
      test_coverage: mod.test_coverage ?? undefined,
    });
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'risk_level', header: 'Risk', render: (_, row) => getRiskPill(row.risk_level) },
    {
      key: 'progress',
      header: 'Progress',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: 80 }}>
            <div className="progress-fill" style={{ width: `${row.progress}%` }}></div>
          </div>
          <span>{row.progress}%</span>
        </div>
      ),
    },
    { key: 'test_coverage', header: 'Coverage', render: (_, row) => `${row.test_coverage?.toFixed(1) ?? 0}%` },
    { key: 'task_count', header: 'Tasks' },
    { key: 'updated_at', header: 'Updated', render: (_, row) => new Date(row.updated_at).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/modules/${row.id}`)} title="View">👁</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search modules..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.risk_level ?? ''} onChange={(e) => setFilters((f) => ({ ...f, risk_level: e.target.value as RiskLevel || undefined, page: 1 }))}>
          <option value="">All Risk</option>
          {RISK_LEVEL_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={modules} columns={columns} loading={loading} emptyMessage="No modules found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))} disabled={page === 1}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))} disabled={page === totalPages}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Module</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Risk Level</label>
                <select className="form-select" value={createForm.risk_level} onChange={(e) => setCreateForm((f) => ({ ...f, risk_level: e.target.value as RiskLevel }))}>
                  {RISK_LEVEL_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={createForm.angular_path ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={createForm.react_path ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={createForm.estimated_hours ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name ?? ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Risk Level</label>
                <select className="form-select" value={editForm.risk_level} onChange={(e) => setEditForm((f) => ({ ...f, risk_level: e.target.value as RiskLevel }))}>
                  {RISK_LEVEL_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={editForm.angular_path ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={editForm.react_path ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (0-100)</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.progress ?? 0} onChange={(e) => setEditForm((f) => ({ ...f, progress: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={editForm.estimated_hours ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (0-100)</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.test_coverage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}