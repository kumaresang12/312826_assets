import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_applications } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectSeverity, DefectStatus, ApplicationResponse } from '../types';
import { DEFECT_SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as DefectStatus | null;
  const initialSeverity = searchParams.get('severity') as DefectSeverity | null;
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({ page: 1, page_size: 20, status: initialStatus || undefined, severity: initialSeverity || undefined });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', application_id: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_defects(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadApps(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', application_id: '', severity: 'medium' });
      setToast('Defect created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_defect(editItem.id, editForm);
      setEditItem(null);
      setToast('Defect updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlineStatus = async (item: DefectResponse, newStatus: DefectStatus) => {
    try {
      await update_defect(item.id, { status: newStatus });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      reported_by: item.reported_by,
      assigned_to: item.assigned_to,
      steps_to_reproduce: item.steps_to_reproduce,
      resolution_notes: item.resolution_notes,
    });
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <select className={`pill pill-${v}`} value={String(v)} onChange={e => handleInlineStatus(row, e.target.value as DefectStatus)}>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'reported_by', header: 'Reporter', render: v => v || '-' },
    { key: 'assigned_to', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search defects..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: (e.target.value as DefectSeverity) || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as DefectStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : items.length === 0 ? (
          <div className="empty-state">
            <p>No defects found.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Defect</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <select value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Defect</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Application</label>
              <select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}>
                <option value="">Select application</option>
                {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reported By</label>
              <input className="form-input" value={form.reported_by || ''} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Steps to Reproduce</label>
              <textarea className="form-textarea" value={form.steps_to_reproduce || ''} onChange={e => setForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.title || !form.application_id}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Defect</h2>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Title</label>
              <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Severity</label>
              <select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as DefectSeverity }))}>
                {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DefectStatus }))}>
                {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Reported By</label>
              <input className="form-input" value={editForm.reported_by || ''} onChange={e => setEditForm(f => ({ ...f, reported_by: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To</label>
              <input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Steps to Reproduce</label>
              <textarea className="form-textarea" value={editForm.steps_to_reproduce || ''} onChange={e => setEditForm(f => ({ ...f, steps_to_reproduce: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}