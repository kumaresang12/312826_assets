import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', wave: 1, priority: 5 });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams, pageNum: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_modules({ ...params, page: pageNum, page_size: 20 });
      setModules(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', wave: 1, priority: 5 });
      setToast('Module created successfully');
      loadData(filters, page);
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
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description,
      wave: mod.wave,
      priority: mod.priority,
      status: mod.status,
      estimated_hours: mod.estimated_hours,
      actual_hours: mod.actual_hours,
      assigned_engineer: mod.assigned_engineer,
      angular_components_count: mod.angular_components_count,
      react_components_count: mod.react_components_count,
      rollout_percentage: mod.rollout_percentage,
      notes: mod.notes,
    });
    setShowEditModal(true);
  };
  const getStatusPillClass = (status: ModuleStatus) => {
    const map: Record<ModuleStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      blocked: 'pill-red',
    };
    return map[status];
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as ModuleStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority' },
    { key: 'assigned_engineer', header: 'Engineer', render: (v) => v || '-' },
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => (
      <div className="progress-wrapper">
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }}></div>
        </div>
        <span className="progress-label">{v}%</span>
      </div>
    )},
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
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
          onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as ModuleStatus || undefined })); setPage(1); }}
        >
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined })); setPage(1); }}
        >
          <option value="">All Waves</option>
          {[1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={modules}
        columns={columns}
        loading={loading}
        emptyMessage="No modules found"
        actions={(row) => (
          <>
            <button className="btn-icon" onClick={() => navigate(`/modules/${row.id}`)} title="View">👁️</button>
            <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Module</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={createForm.wave} onChange={(e) => setCreateForm({ ...createForm, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={createForm.estimated_hours || ''} onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Engineer</label>
                <input className="form-input" value={createForm.assigned_engineer || ''} onChange={(e) => setCreateForm({ ...createForm, assigned_engineer: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Components Count</label>
                <input type="number" className="form-input" value={createForm.angular_components_count || ''} onChange={(e) => setCreateForm({ ...createForm, angular_components_count: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || ''} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Engineer</label>
                <input className="form-input" value={editForm.assigned_engineer || ''} onChange={(e) => setEditForm({ ...editForm, assigned_engineer: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Components</label>
                <input type="number" className="form-input" value={editForm.angular_components_count || ''} onChange={(e) => setEditForm({ ...editForm, angular_components_count: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Components</label>
                <input type="number" className="form-input" value={editForm.react_components_count || ''} onChange={(e) => setEditForm({ ...editForm, react_components_count: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.rollout_percentage || ''} onChange={(e) => setEditForm({ ...editForm, rollout_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}