import { useEffect, useState } from 'react';
import { list_orientation_modules, create_orientation_module, update_orientation_module, delete_orientation_module } from '../api-client';
import type { OrientationModuleResponse, OrientationModuleCreate, OrientationModuleUpdate, OrientationModuleListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function OrientationPage() {
  const [modules, setModules] = useState<OrientationModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<OrientationModuleListParams>({ page: 1, page_size: 20, sort_by: 'sequence_order', order: 'asc' });
  const [showModal, setShowModal] = useState(false);
  const [editModule, setEditModule] = useState<OrientationModuleResponse | null>(null);
  const [form, setForm] = useState<OrientationModuleCreate>({ title: '', sequence_order: 1, is_required: true });
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async (params: OrientationModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_orientation_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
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

  const handleRequiredFilter = (value: string) => {
    if (value === 'true') setFilters(f => ({ ...f, is_required: true, page: 1 }));
    else if (value === 'false') setFilters(f => ({ ...f, is_required: false, page: 1 }));
    else setFilters(f => ({ ...f, is_required: undefined, page: 1 }));
  };

  const openCreate = () => {
    setEditModule(null);
    setForm({ title: '', sequence_order: modules.length + 1, is_required: true });
    setShowModal(true);
  };

  const openEdit = (m: OrientationModuleResponse) => {
    setEditModule(m);
    setForm({
      title: m.title,
      description: m.description,
      video_url: m.video_url,
      duration_minutes: m.duration_minutes,
      sequence_order: m.sequence_order,
      is_required: m.is_required,
      passing_score: m.passing_score
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editModule) {
        const updateData: OrientationModuleUpdate = { ...form };
        await update_orientation_module(editModule.id, updateData);
        setToast('Module updated');
      } else {
        await create_orientation_module(form);
        setToast('Module created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_orientation_module(id);
      setToast('Module deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleReorder = async (m: OrientationModuleResponse, direction: 'up' | 'down') => {
    const newOrder = direction === 'up' ? m.sequence_order - 1 : m.sequence_order + 1;
    if (newOrder < 1) return;
    setActionLoading(m.id);
    try {
      await update_orientation_module(m.id, { sequence_order: newOrder });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const columns: Column<OrientationModuleResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'duration_minutes', header: 'Duration', render: v => v ? `${v} min` : '-' },
    { key: 'sequence_order', header: 'Order' },
    { key: 'is_required', header: 'Required', render: v => v ? <span className="pill pill-completed">Yes</span> : <span className="pill pill-not_started">No</span> },
    { key: 'passing_score', header: 'Passing Score', render: v => v !== null ? `${v}%` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleReorder(row, 'up')} disabled={actionLoading === row.id || row.sequence_order <= 1} title="Move Up">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>
        </button>
        <button className="icon-btn" onClick={() => handleReorder(row, 'down')} disabled={actionLoading === row.id} title="Move Down">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orientation Modules</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Module</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" onChange={e => handleRequiredFilter(e.target.value)}>
            <option value="">All Modules</option>
            <option value="true">Required Only</option>
            <option value="false">Optional Only</option>
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<OrientationModuleResponse> data={modules} columns={columns} keyField="id" />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <span>Page {page} of {Math.ceil(total / 20)}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editModule ? 'Edit Module' : 'Add Module'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Video URL</label>
                <input type="text" className="form-input" value={form.video_url || ''} onChange={e => setForm({ ...form, video_url: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input type="number" className="form-input" value={form.duration_minutes || ''} onChange={e => setForm({ ...form, duration_minutes: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Sequence Order</label>
                <input type="number" className="form-input" min="1" value={form.sequence_order} onChange={e => setForm({ ...form, sequence_order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Passing Score (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.passing_score ?? ''} onChange={e => setForm({ ...form, passing_score: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_required ?? true} onChange={e => setForm({ ...form, is_required: e.target.checked })} />
                  <span>Required Module</span>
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}