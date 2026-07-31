import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import { APP_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, AppType } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', app_type: 'customer_portal' });
  const [submitting, setSubmitting] = useState(false);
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
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', app_type: 'customer_portal' });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      app_type: item.app_type,
      angular_version: item.angular_version,
      total_components: item.total_components,
      target_completion_date: item.target_completion_date,
      tech_lead: item.tech_lead,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ApplicationUpdate = { ...form };
        await update_application(editItem.id, updateData);
        setToast('Application updated successfully');
      } else {
        await create_application(form);
        setToast('Application created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_application(item.id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const classes: Record<ApplicationStatus, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      on_hold: 'pill-orange',
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'app_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'progress_percentage', header: 'Progress', render: (v, row) => (
      <div>
        <div className="progress-bar" style={{ width: '100px' }}>
          <div className="progress-fill" style={{ width: `${row.progress_percentage}%` }} />
        </div>
        <div className="progress-text">{row.progress_percentage}%</div>
      </div>
    )},
    { key: 'total_components', header: 'Total' },
    { key: 'migrated_components', header: 'Migrated' },
    { key: 'tech_lead', header: 'Tech Lead' },
    { key: 'target_completion_date', header: 'Target Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input className="filter-input" placeholder="Search by name..." value={searchInput} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.app_type || ''} onChange={(e) => handleFilterChange('app_type', e.target.value)}>
          <option value="">All Types</option>
          {APP_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No applications found."
          actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁</button>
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
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Create Application'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">App Type</label>
                <select className="form-select" value={form.app_type} onChange={(e) => setForm({ ...form, app_type: e.target.value as AppType })}>
                  {APP_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Version</label>
                <input className="form-input" value={form.angular_version || ''} onChange={(e) => setForm({ ...form, angular_version: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Components</label>
                <input className="form-input" type="number" value={form.total_components || ''} onChange={(e) => setForm({ ...form, total_components: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input className="form-input" type="date" value={form.target_completion_date || ''} onChange={(e) => setForm({ ...form, target_completion_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={form.tech_lead || ''} onChange={(e) => setForm({ ...form, tech_lead: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}