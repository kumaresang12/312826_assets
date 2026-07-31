import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_modules, create_defect, update_defect, delete_defect } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, DefectPriority, DefectStatus, Module } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const priorityPillClass: Record<DefectPriority, string> = {
  p0: 'pill-red',
  p1: 'pill-orange',
  p2: 'pill-yellow',
  p3: 'pill-gray',
};
const statusPillClass: Record<DefectStatus, string> = {
  open: 'pill-red',
  in_progress: 'pill-blue',
  resolved: 'pill-green',
  closed: 'pill-gray',
};

export default function DefectsPage() {
  const [defects, setDefects] = useState<Defect[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    module_id: undefined,
    priority: (searchParams.get('priority') as DefectPriority) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDefect, setEditingDefect] = useState<Defect | null>(null);
  const [createForm, setCreateForm] = useState<DefectCreate>({
    module_id: '',
    title: '',
    description: '',
    priority: 'p2',
    reporter: '',
    assignee: '',
  });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  const loadDefects = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setDefects(res.items);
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

  const loadModules = async () => {
    try {
      const res = await list_modules({ page_size: 100 });
      setModules(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadDefects(filters);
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
      await create_defect(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', title: '', description: '', priority: 'p2', reporter: '', assignee: '' });
      setToast('Defect created successfully');
      loadDefects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (defect: Defect) => {
    setEditingDefect(defect);
    setEditForm({
      title: defect.title,
      description: defect.description,
      priority: defect.priority,
      status: defect.status,
      assignee: defect.assignee,
      resolution_notes: defect.resolution_notes,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingDefect) return;
    setSubmitting(true);
    try {
      await update_defect(editingDefect.id, editForm);
      setShowEditModal(false);
      setEditingDefect(null);
      setToast('Defect updated successfully');
      loadDefects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted successfully');
      loadDefects(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();

  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'priority', header: 'Priority', render: (_, row) => <span className={`pill ${priorityPillClass[row.priority]}`}>{row.priority.toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`pill ${statusPillClass[row.status]}`}>{row.status.replace('_', ' ')}</span> },
    { key: 'reporter', header: 'Reporter' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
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
        <h2 className="page-title">Defects</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search defects..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as DefectPriority || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as DefectStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={defects}
        columns={columns}
        loading={loading}
        emptyMessage="No defects found"
        onRowClick={(row) => navigate(`/defects/${row.id}`)}
        actions={(row) => (
          <>
            <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
            <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {defects.length} of {total} defects</div>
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
              <h3 className="modal-title">Create Defect</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm((f) => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select Module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as DefectPriority }))}>
                  {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reporter <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.reporter} onChange={(e) => setCreateForm((f) => ({ ...f, reporter: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={createForm.assignee || ''} onChange={(e) => setCreateForm((f) => ({ ...f, assignee: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.module_id || !createForm.title || !createForm.description || !createForm.reporter}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingDefect && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Defect</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as DefectPriority }))}>
                  {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DefectStatus }))}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm((f) => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm((f) => ({ ...f, resolution_notes: e.target.value }))} />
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