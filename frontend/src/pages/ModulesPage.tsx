import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { Module, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, ModulePhase } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass: Record<ModuleStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  rolled_back: 'pill-red',
};

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    phase: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({
    name: '',
    description: '',
    phase: 'phase_2',
    total_components: 1,
    target_date: '',
    assigned_lead: '',
    notes: '',
  });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', phase: 'phase_2', total_components: 1, target_date: '', assigned_lead: '', notes: '' });
      setToast('Module created successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (mod: Module) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description,
      status: mod.status,
      total_components: mod.total_components,
      migrated_components: mod.migrated_components,
      target_date: mod.target_date,
      assigned_lead: mod.assigned_lead,
      notes: mod.notes,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingModule) return;
    setSubmitting(true);
    try {
      await update_module(editingModule.id, editForm);
      setShowEditModal(false);
      setEditingModule(null);
      setToast('Module updated successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Module>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill ${statusPillClass[row.status]}`}>{row.status.replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: (_, row) => (
      <div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${row.progress_percent}%` }}></div></div>
        <div className="progress-text">{row.progress_percent.toFixed(0)}%</div>
      </div>
    )},
    { key: 'migrated_components', header: 'Components', render: (_, row) => `${row.migrated_components}/${row.total_components}` },
    { key: 'target_date', header: 'Target Date' },
    { key: 'assigned_lead', header: 'Lead' },
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Migration Modules</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search modules..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value as ModulePhase || undefined, page: 1 }))}>
            <option value="">All Phases</option>
            {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={modules}
        columns={columns}
        loading={loading}
        emptyMessage="No modules found"
        onRowClick={(row) => navigate(`/modules/${row.id}`)}
        actions={(row) => (
          <>
            <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
            <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {modules.length} of {total} modules</div>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Module</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={createForm.phase} onChange={(e) => setCreateForm((f) => ({ ...f, phase: e.target.value as ModulePhase }))}>
                  {MODULE_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Components <span className="required">*</span></label>
                <input type="number" className="form-input" min={1} value={createForm.total_components} onChange={(e) => setCreateForm((f) => ({ ...f, total_components: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.target_date} onChange={(e) => setCreateForm((f) => ({ ...f, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Lead <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.assigned_lead} onChange={(e) => setCreateForm((f) => ({ ...f, assigned_lead: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.target_date || !createForm.assigned_lead}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Module</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Components</label>
                <input type="number" className="form-input" min={1} value={editForm.total_components || 0} onChange={(e) => setEditForm((f) => ({ ...f, total_components: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Migrated Components</label>
                <input type="number" className="form-input" min={0} value={editForm.migrated_components || 0} onChange={(e) => setEditForm((f) => ({ ...f, migrated_components: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Lead</label>
                <input type="text" className="form-input" value={editForm.assigned_lead || ''} onChange={(e) => setEditForm((f) => ({ ...f, assigned_lead: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}