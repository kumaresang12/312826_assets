import { useState, useEffect } from 'react';
import { list_orientation_modules, create_orientation_module, update_orientation_module, delete_orientation_module } from '../api-client';
import type { OrientationModuleResponse, OrientationModuleCreate, OrientationModuleUpdate, OrientationModuleListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function OrientationModulesPage() {
  const [modules, setModules] = useState<OrientationModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<OrientationModuleListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<OrientationModuleResponse | null>(null);
  const [form, setForm] = useState<OrientationModuleCreate>({ title: '', sequence_order: 1, is_required: true });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadModules = async (params: OrientationModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_orientation_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadModules(filters); }, [filters]);
  const openCreateModal = () => {
    setEditingModule(null);
    setForm({ title: '', sequence_order: modules.length + 1, is_required: true });
    setShowModal(true);
  };
  const openEditModal = (mod: OrientationModuleResponse) => {
    setEditingModule(mod);
    setForm({ title: mod.title, description: mod.description, video_url: mod.video_url, content_html: mod.content_html, sequence_order: mod.sequence_order, duration_minutes: mod.duration_minutes, is_required: mod.is_required, passing_score: mod.passing_score });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingModule) {
        const updateData: OrientationModuleUpdate = { title: form.title, description: form.description, video_url: form.video_url, content_html: form.content_html, sequence_order: form.sequence_order, duration_minutes: form.duration_minutes, is_required: form.is_required, passing_score: form.passing_score };
        await update_orientation_module(editingModule.id, updateData);
        showToast('Module updated successfully', 'success');
      } else {
        await create_orientation_module(form);
        showToast('Module created successfully', 'success');
      }
      setShowModal(false);
      loadModules(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_orientation_module(id);
      showToast('Module deleted successfully', 'success');
      loadModules(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleRequired = async (mod: OrientationModuleResponse) => {
    setToggling(mod.id);
    try {
      await update_orientation_module(mod.id, { is_required: !mod.is_required });
      showToast(`Module marked as ${!mod.is_required ? 'required' : 'optional'}`, 'success');
      loadModules(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setToggling(null);
    }
  };
  const columns: Column<OrientationModuleResponse>[] = [
    { key: 'sequence_order', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'duration_minutes', header: 'Duration', render: (v) => v ? `${v} min` : '-' },
    { key: 'is_required', header: 'Required', render: (v, row) => (
      <button className={`pill ${v ? 'pill-green' : 'pill-gray'}`} onClick={() => handleToggleRequired(row)} disabled={toggling === row.id} style={{ cursor: 'pointer', border: 'none' }}>
        {toggling === row.id ? '...' : (v ? 'Required' : 'Optional')}
      </button>
    )},
    { key: 'passing_score', header: 'Pass Score', render: (v) => v ? `${v}%` : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orientation Modules</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.is_required === undefined ? '' : String(filters.is_required)} onChange={(e) => setFilters(f => ({ ...f, is_required: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Modules</option>
          <option value="true">Required Only</option>
          <option value="false">Optional Only</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading modules...</div> : (
          <>
            <DataTable data={modules} columns={columns} actions={(row) => (
              <>
                <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {modules.length} of {total} modules</span>
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingModule ? 'Edit Module' : 'Add Module'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Video URL</label>
                <input type="url" className="form-input" value={form.video_url || ''} onChange={(e) => setForm(f => ({ ...f, video_url: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order <span className="required">*</span></label>
                <input type="number" className="form-input" min="1" value={form.sequence_order} onChange={(e) => setForm(f => ({ ...f, sequence_order: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input type="number" className="form-input" min="0" value={form.duration_minutes || ''} onChange={(e) => setForm(f => ({ ...f, duration_minutes: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Score (0-100)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.passing_score || ''} onChange={(e) => setForm(f => ({ ...f, passing_score: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_required} onChange={(e) => setForm(f => ({ ...f, is_required: e.target.checked }))} />
                  <span>Required module</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}