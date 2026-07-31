import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, Epic } from '../types';
import { MODULE_STATUS_OPTIONS, EPIC_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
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
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    epic: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', epic: 'M1', description: '', target_date: null });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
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
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', epic: 'M1', description: '', target_date: null });
      setToast('Module created successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editingModule) return;
    setSaving(true);
    try {
      await update_module(editingModule.id, editForm);
      setShowEditModal(false);
      setEditingModule(null);
      setToast('Module updated successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (module: ModuleResponse) => {
    if (!window.confirm(`Delete module "${module.name}"?`)) return;
    try {
      await delete_module(module.id);
      setToast('Module deleted successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (module: ModuleResponse) => {
    setEditingModule(module);
    setEditForm({
      name: module.name,
      epic: module.epic,
      description: module.description,
      status: module.status,
      progress_percent: module.progress_percent,
      target_date: module.target_date,
      rollout_percentage: module.rollout_percentage,
      lighthouse_score: module.lighthouse_score,
      code_coverage: module.code_coverage,
    });
    setShowEditModal(true);
  };
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow',
      deployed: 'pill-green', rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const getScoreClass = (score: number | null, t1: number, t2: number) => {
    if (score === null) return '';
    if (score >= t1) return 'success';
    if (score >= t2) return 'warning';
    return 'error';
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'epic', header: 'Epic', render: (v) => <span className="pill pill-indigo">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill blue" style={{ width: `${v}%` }} />
        </div>
        <div className="progress-label">{v}%</div>
      </div>
    )},
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => (
      <div>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill green" style={{ width: `${v}%` }} />
        </div>
        <div className="progress-label">{v}%</div>
      </div>
    )},
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v, row) => (
      <span className={`stat-value ${getScoreClass(row.lighthouse_score, 90, 50)}`} style={{ fontSize: '0.875rem' }}>
        {v !== null ? v : 'N/A'}
      </span>
    )},
    { key: 'target_date', header: 'Target Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search modules..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.epic || ''}
          onChange={(e) => setFilters((f) => ({ ...f, epic: e.target.value as Epic || undefined, page: 1 }))}
        >
          <option value="">All Epics</option>
          {EPIC_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading modules...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : modules.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No modules found</div>
            <div className="empty-state-text">Create your first module to get started</div>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
          </div>
        ) : (
          <>
            <DataTable data={modules} columns={columns} keyField="id" onRowClick={(row) => navigate(`/modules/${row.id}`)} />
            <div className="pagination">
              <div className="pagination-info">Showing {modules.length} of {total} modules</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={modules.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Create Module</div>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Epic <span className="required">*</span></label>
                <select className="form-select" value={createForm.epic} onChange={(e) => setCreateForm((f) => ({ ...f, epic: e.target.value as Epic }))}>
                  {EPIC_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={createForm.target_date || ''} onChange={(e) => setCreateForm((f) => ({ ...f, target_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !createForm.name || !createForm.description} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Module</div>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Epic <span className="required">*</span></label>
                <select className="form-select" value={editForm.epic || ''} onChange={(e) => setEditForm((f) => ({ ...f, epic: e.target.value as Epic }))}>
                  {EPIC_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress % <span className="required">*</span></label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, progress_percent: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout % <span className="required">*</span></label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.rollout_percentage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, rollout_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.lighthouse_score ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Code Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.code_coverage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, code_coverage: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleEdit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}