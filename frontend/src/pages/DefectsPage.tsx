import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_applications } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ApplicationResponse } from '../types';
import { DEFECT_STATUS_OPTIONS, SEVERITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: '',
    status: (searchParams.get('status') as DefectListParams['status']) || undefined,
    severity: (searchParams.get('severity') as DefectListParams['severity']) || undefined,
    application_id: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', application_id: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<DefectUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApplications(res.items);
      } catch (e) { console.error(e); }
    };
    loadApps();
  }, []);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setItems(res.items);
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
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_defect(form);
      setShowModal(false);
      setForm({ title: '', description: '', application_id: '', severity: 'medium' });
      setToast('Defect created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_defect(editItem.id, editForm);
      setEditItem(null);
      setToast('Defect updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setToast('Defect deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to,
      resolution_notes: item.resolution_notes
    });
  };
  const getSeverityPill = (s: string) => {
    const colors: Record<string, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Defect</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search defects..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={(e) => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters(f => ({ ...f, severity: e.target.value as DefectListParams['severity'] || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as DefectListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="empty-state"><p>{error}</p></div>}
      {loading ? <div className="loading"><div className="spinner" /></div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > totalPages) return null;
                return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>;
              })}
              <button className="page-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
          <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>Showing {items.length} of {total} defects</p>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Defect</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title *</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description *</label><textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Application *</label><select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}><option value="">Select application</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Severity *</label><select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as DefectCreate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reported By</label><input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Defect</h2><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title *</label><input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description *</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity *</label><select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as DefectUpdate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status *</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DefectUpdate['status'] })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}