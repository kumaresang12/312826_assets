import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const STATUS_PILL_CLASS: Record<ApplicationStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  dev_complete: 'pill-purple',
  cutover_ready: 'pill-orange',
  in_hypercare: 'pill-yellow',
  completed: 'pill-green',
};
const STATUS_LABELS: Record<ApplicationStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  dev_complete: 'Dev Complete',
  cutover_ready: 'Cutover Ready',
  in_hypercare: 'In Hypercare',
  completed: 'Completed',
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate & { unit_test_coverage?: number; integration_test_coverage?: number }>({
    name: '',
    wave: 1,
    java_version: '',
    target_python_version: '',
    status: 'not_started',
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_applications(params);
      setApps(res.items);
      setTotal(res.total);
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
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
      setSearchParams((p) => { val ? p.set('search', val) : p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleWaveChange = (val: string) => {
    const wave = val ? Number(val) : undefined;
    setFilters((f) => ({ ...f, wave, page: 1 }));
    setSearchParams((p) => { wave ? p.set('wave', String(wave)) : p.delete('wave'); return p; });
  };
  const handleStatusFilterChange = (val: string) => {
    const status = val as ApplicationStatus | undefined;
    setFilters((f) => ({ ...f, status: status || undefined, page: 1 }));
    setSearchParams((p) => { status ? p.set('status', status) : p.delete('status'); return p; });
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', wave: 1, java_version: '', target_python_version: '', status: 'not_started' });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      wave: item.wave,
      java_version: item.java_version,
      target_python_version: item.target_python_version,
      repository_url: item.repository_url,
      team_lead: item.team_lead,
      status: item.status,
      unit_test_coverage: item.unit_test_coverage,
      integration_test_coverage: item.integration_test_coverage,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setApps((a) => a.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setApps((a) => [created, ...a]);
        setTotal((t) => t + 1);
        setToast('Application created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setApps((a) => a.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    try {
      const updated = await update_application(id, { status });
      setApps((a) => a.map((x) => (x.id === id ? updated : x)));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
    setStatusDropdown(null);
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${STATUS_PILL_CLASS[row.status]}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {STATUS_LABELS[row.status]}
          </span>
          {statusDropdown === row.id && (
            <div className="status-menu">
              {APPLICATION_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-option" onClick={(e) => { e.stopPropagation(); handleStatusChange(row.id, s); }}>
                  {STATUS_LABELS[s]}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'java_version', header: 'Java Version' },
    { key: 'target_python_version', header: 'Python Version' },
    {
      key: 'unit_test_coverage',
      header: 'Unit Coverage',
      render: (v) => v !== undefined && v !== null ? (
        <div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
          <div className="progress-text">{Number(v).toFixed(1)}%</div>
        </div>
      ) : '-',
    },
    { key: 'team_lead', header: 'Team Lead', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-btns" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-input" value={filters.wave || ''} onChange={(e) => handleWaveChange(e.target.value)}>
          <option value="">All Waves</option>
          {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={(e) => handleStatusFilterChange(e.target.value)}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : apps.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <p>No applications found</p>
          </div>
        ) : (
          <>
            <DataTable<ApplicationResponse> data={apps} columns={columns} />
            <div className="pagination">
              <span className="pagination-info">Showing {apps.length} of {total}</span>
              <div className="pagination-btns">
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={apps.length < (filters.page_size || 20)}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Add Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-control" value={form.wave} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>
                    {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Version</label>
                  <input className="form-control" value={form.java_version} onChange={(e) => setForm({ ...form, java_version: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Python Version</label>
                  <input className="form-control" value={form.target_python_version} onChange={(e) => setForm({ ...form, target_python_version: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-control" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <input className="form-control" value={form.team_lead || ''} onChange={(e) => setForm({ ...form, team_lead: e.target.value })} />
              </div>
              {editItem && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Unit Test Coverage (%)</label>
                    <input type="number" min="0" max="100" className="form-control" value={form.unit_test_coverage ?? ''} onChange={(e) => setForm({ ...form, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Integration Test Coverage (%)</label>
                    <input type="number" min="0" max="100" className="form-control" value={form.integration_test_coverage ?? ''} onChange={(e) => setForm({ ...form, integration_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.java_version || !form.target_python_version}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}