import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_applications, create_application, update_application, delete_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
function getStatusPill(status: string) {
  const styles: Record<string, string> = {
    not_started: 'pill pill-gray',
    in_progress: 'pill pill-blue',
    migrated: 'pill pill-green',
    failed: 'pill pill-red',
    rolled_back: 'pill pill-orange'
  };
  return <span className={styles[status] || 'pill pill-gray'}>{status.replace('_', ' ')}</span>;
}
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ApplicationListParams['status']) || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    environment: (searchParams.get('environment') as ApplicationListParams['environment']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    name: '',
    description: '',
    environment: 'development',
    wave_id: null,
    owner: '',
    source_infrastructure: '',
    target_infrastructure: '',
    scheduled_date: null
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const [appRes, waveRes] = await Promise.all([
        list_applications(params),
        list_waves({ page_size: 100 })
      ]);
      setApplications(appRes.items);
      setTotal(appRes.total);
      setPage(appRes.page);
      setTotalPages(appRes.total_pages);
      setWaves(waveRes.items);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingApp(null);
    setForm({
      name: '',
      description: '',
      environment: 'development',
      wave_id: null,
      owner: '',
      source_infrastructure: '',
      target_infrastructure: '',
      scheduled_date: null
    });
    setShowModal(true);
  };
  const openEditModal = (app: ApplicationResponse) => {
    setEditingApp(app);
    setForm({
      name: app.name,
      description: app.description || '',
      environment: app.environment,
      wave_id: app.wave_id,
      owner: app.owner || '',
      source_infrastructure: app.source_infrastructure || '',
      target_infrastructure: app.target_infrastructure || '',
      scheduled_date: app.scheduled_date
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingApp) {
        const updateData: ApplicationUpdate = { ...form };
        const updated = await update_application(editingApp.id, updateData);
        setApplications(apps => apps.map(a => a.id === updated.id ? updated : a));
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setApplications(apps => [...apps, created]);
        setTotal(t => t + 1);
        setToast('Application created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete "${app.name}"?`)) return;
    try {
      await delete_application(app.id);
      setApplications(apps => apps.filter(a => a.id !== app.id));
      setTotal(t => t - 1);
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleView = (app: ApplicationResponse) => {
    navigate(`/applications/${app.id}`);
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'environment', header: 'Environment', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'owner', header: 'Owner', render: v => v || '-' },
    { key: 'scheduled_date', header: 'Scheduled', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Application</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-input"
          value={filters.wave_id || ''}
          onChange={e => handleFilterChange('wave_id', e.target.value)}
        >
          <option value="">All Waves</option>
          {waves.map(w => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        <select
          className="filter-input"
          value={filters.environment || ''}
          onChange={e => handleFilterChange('environment', e.target.value)}
        >
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map(e => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable<ApplicationResponse>
          data={applications}
          columns={columns}
          loading={loading}
          onView={handleView}
          onEdit={openEditModal}
          onDelete={handleDelete}
          emptyMessage="No applications found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">
              Showing {applications.length} of {total} applications
            </span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === 1}
                onClick={() => handlePageChange(page - 1)}
              >
                Previous
              </button>
              <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page === totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingApp ? 'Edit Application' : 'Create Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select
                  className="form-input"
                  value={form.environment}
                  onChange={e => setForm(f => ({ ...f, environment: e.target.value as typeof form.environment }))}
                >
                  {ENVIRONMENT_OPTIONS.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select
                  className="form-input"
                  value={form.wave_id || ''}
                  onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}
                >
                  <option value="">No Wave</option>
                  {waves.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.owner}
                  onChange={e => setForm(f => ({ ...f, owner: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Source Infrastructure</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.source_infrastructure}
                  onChange={e => setForm(f => ({ ...f, source_infrastructure: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Infrastructure</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.target_infrastructure}
                  onChange={e => setForm(f => ({ ...f, target_infrastructure: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.scheduled_date || ''}
                  onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name}>
                {editingApp ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}