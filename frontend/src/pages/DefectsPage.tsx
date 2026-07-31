import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, list_applications, list_components, create_defect, update_defect, delete_defect } from '../api-client';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ApplicationResponse, ComponentResponse, Severity, DefectStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<DefectResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [comps, setComps] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialFilters: DefectListParams = {};
  const urlStatus = searchParams.get('status');
  const urlSeverity = searchParams.get('severity');
  if (urlStatus) initialFilters.status = urlStatus as DefectStatus;
  if (urlSeverity) initialFilters.severity = urlSeverity as Severity;
  const [filters, setFilters] = useState<DefectListParams>(initialFilters);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', application_id: '', severity: 'P2' });
  const [submitting, setSubmitting] = useState(false);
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
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadComps = async (appId?: string) => {
    try {
      const res = await list_components({ application_id: appId, page_size: 100 });
      setComps(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApps();
  }, []);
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
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof DefectListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', application_id: '', severity: 'P2' });
    setComps([]);
    setShowModal(true);
  };
  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      application_id: item.application_id,
      component_id: item.component_id,
      severity: item.severity,
      reported_by: item.reported_by,
      assigned_to: item.assigned_to,
    });
    if (item.application_id) loadComps(item.application_id);
    setShowModal(true);
  };
  const handleAppChange = (appId: string) => {
    setForm({ ...form, application_id: appId, component_id: undefined });
    if (appId) loadComps(appId);
    else setComps([]);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: DefectUpdate = { ...form };
        await update_defect(editItem.id, updateData);
        setToast('Defect updated');
      } else {
        await create_defect(form);
        setToast('Defect created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: DefectResponse) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      setToast('Defect deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getSeverityPill = (s: Severity) => {
    const classes: Record<Severity, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
    return <span className={`pill ${classes[s]}`}>{s}</span>;
  };
  const getStatusPill = (status: DefectStatus) => {
    const classes: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (_, row) => getSeverityPill(row.severity) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'assigned_to', header: 'Assigned To' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Defect</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input className="filter-input" placeholder="Search by title..." value={searchInput} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={(e) => handleFilterChange('application_id', e.target.value)}>
          <option value="">All Applications</option>
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No defects found."
          actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages} ({total} items)</span>
            <button className="btn btn-secondary pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={form.application_id} onChange={(e) => handleAppChange(e.target.value)}>
                  <option value="">Select application</option>
                  {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })} disabled={!form.application_id}>
                  <option value="">Select component (optional)</option>
                  {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as DefectUpdate).status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus } as DefectCreate)}>
                    {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea className="form-textarea" value={(form as DefectUpdate).resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value } as DefectCreate)} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title || !form.application_id}>{submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}