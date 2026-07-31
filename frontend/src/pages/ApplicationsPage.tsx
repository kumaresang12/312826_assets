import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS, CATEGORY_OPTIONS, Wave, ApplicationStatus, Category } from '../types';
import DataTable, { Column } from '../components/DataTable';
const waveColors: Record<string, string> = { wave_1: 'pill-purple', wave_2: 'pill-blue', wave_3: 'pill-teal', wave_4: 'pill-indigo' };
const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-red' };
const categoryColors: Record<string, string> = { customer_portal: 'pill-blue', internal_tool: 'pill-gray', admin_dashboard: 'pill-purple', legacy: 'pill-orange' };
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', wave: 'wave_1', category: 'customer_portal' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications({ ...params, page });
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
    setForm({ name: '', wave: 'wave_1', category: 'customer_portal' });
    setShowModal(true);
  };
  const handleEdit = (item: ApplicationResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      wave: item.wave,
      category: item.category,
      status: item.status,
      progress_percentage: item.progress_percentage,
      unit_test_coverage: item.unit_test_coverage || undefined,
      integration_test_coverage: item.integration_test_coverage || undefined,
      e2e_test_coverage: item.e2e_test_coverage || undefined,
      bundle_size_kb: item.bundle_size_kb || undefined,
      tech_lead: item.tech_lead || undefined,
    });
    setShowModal(true);
  };
  const handleDelete = async (item: ApplicationResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_application(item.id);
      setData((d) => d.filter((x) => x.id !== item.id));
      setToast('Application deleted');
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setData((d) => d.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setData((d) => [...d, created]);
        setToast('Application created');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => <span className={`pill ${waveColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'category', header: 'Category', render: (v) => <span className={`pill ${categoryColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'progress_percentage', header: 'Progress', render: (v) => (
      <span style={{ display: 'flex', alignItems: 'center' }}>
        <span className="progress-bar"><span className="progress-fill" style={{ width: `${v}%` }} /></span>
        <span className="progress-text">{v}%</span>
      </span>
    )},
    { key: 'tech_lead', header: 'Tech Lead', render: (v) => v || '—' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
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
        <h1 className="page-title">Applications ({total})</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Application</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, wave: (e.target.value || undefined) as Wave | undefined })); }} value={filters.wave || ''}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ApplicationStatus | undefined })); }} value={filters.status || ''}>
          <option value="">All Status</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, category: (e.target.value || undefined) as Category | undefined })); }} value={filters.category || ''}>
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={data} columns={columns} keyField="id" onRowClick={(row) => navigate(`/applications/${row.id}`)} />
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
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Application'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: e.target.value as typeof form.wave })} required>
                  {WAVE_OPTIONS.map((w) => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })} required>
                  {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress_percentage || 0} onChange={(e) => setForm({ ...form, progress_percentage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.unit_test_coverage || ''} onChange={(e) => setForm({ ...form, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Integration Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.integration_test_coverage || ''} onChange={(e) => setForm({ ...form, integration_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">E2E Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.e2e_test_coverage || ''} onChange={(e) => setForm({ ...form, e2e_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Bundle Size (KB)</label>
                <input className="form-input" type="number" min="0" value={form.bundle_size_kb || ''} onChange={(e) => setForm({ ...form, bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={form.tech_lead || ''} onChange={(e) => setForm({ ...form, tech_lead: e.target.value })} />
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