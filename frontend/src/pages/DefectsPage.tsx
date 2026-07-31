import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_applications } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ApplicationResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS, DefectPriority, DefectStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
const priorityColors: Record<string, string> = { p0_critical: 'pill-red', p1_high: 'pill-orange', p2_medium: 'pill-yellow', p3_low: 'pill-gray' };
const statusColors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<DefectResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>(() => ({
    status: searchParams.get('status') as DefectListParams['status'] || undefined,
    priority: searchParams.get('priority') as DefectListParams['priority'] || undefined,
  }));
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', application_id: '', priority: 'p2_medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApplications(res.items);
      } catch (e) { /* ignore */ }
    };
    loadApps();
  }, []);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects({ ...params, page });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ title: '', application_id: applications[0]?.id || '', priority: 'p2_medium' });
    setShowModal(true);
  };
  const handleEdit = (item: DefectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description || undefined,
      application_id: item.application_id,
      priority: item.priority,
      status: item.status,
      assigned_to: item.assigned_to || undefined,
      resolution_notes: item.resolution_notes || undefined,
    });
    setShowModal(true);
  };
  const handleDelete = async (item: DefectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      setData((d) => d.filter((x) => x.id !== item.id));
      setToast('Defect deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = {
          title: form.title,
          description: form.description,
          priority: form.priority,
          status: form.status,
          assigned_to: form.assigned_to,
          resolution_notes: form.resolution_notes,
        };
        const updated = await update_defect(editItem.id, updateData);
        setData((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Defect updated');
      } else {
        const created = await create_defect(form);
        setData((d) => [...d, created]);
        setToast('Defect created');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => handleEdit(row, e)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects ({total})</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Defect</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by title..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, application_id: e.target.value || undefined })); }} value={filters.application_id || ''}>
          <option value="">All Applications</option>
          {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, priority: (e.target.value || undefined) as DefectPriority | undefined })); }} value={filters.priority || ''}>
          <option value="">All Priorities</option>
          {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: (e.target.value || undefined) as DefectStatus | undefined })); }} value={filters.status || ''}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={data} columns={columns} keyField="id" onRowClick={(row) => navigate(`/defects/${row.id}`)} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'New Defect'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })} required>
                    <option value="">Select Application</option>
                    {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as typeof form.priority })} required>
                  {DEFECT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}